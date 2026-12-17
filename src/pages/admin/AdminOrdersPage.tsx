import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  MapPin,
  FileText,
  X,
  ChevronDown,
  Package,
  Calendar,
  Printer,
} from 'lucide-react';
import type { Order, OrderStatus } from '../../types';
import { fetchAdminOrders, updateAdminOrderStatus } from '../../lib/adminApi';
import { formatCurrency } from '../../lib/orderUtils';
import { openOrderReceipt } from '../../lib/receiptPrinter';

const STATUS_OPTIONS: { value: OrderStatus; label: string; badgeClass: string }[] = [
  {
    value: 'pending_payment',
    label: 'Pendiente de pago',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    value: 'paid',
    label: 'Pago confirmado',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  {
    value: 'in_production',
    label: 'En producción',
    badgeClass: 'bg-[#FBE4EE] text-[#d84e85] border-[#F49BC2]',
  },
  {
    value: 'shipped',
    label: 'Enviado / Listo',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  {
    value: 'delivered',
    label: 'Entregado',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    value: 'cancelled',
    label: 'Cancelado',
    badgeClass: 'bg-gray-100 text-gray-600 border-gray-300',
  },
];

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [datePreset, setDatePreset] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  const toggleOrderItems = (orderId: string) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const applyDatePreset = (preset: 'all' | 'today' | '7d' | '30d' | 'custom') => {
    setDatePreset(preset);
    const today = new Date();
    const toLocalIsoDate = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (preset === 'today') {
      const iso = toLocalIsoDate(today);
      setDateFrom(iso);
      setDateTo(iso);
    } else if (preset === '7d') {
      const past = new Date(today.getTime() - 86400000 * 7);
      setDateFrom(toLocalIsoDate(past));
      setDateTo(toLocalIsoDate(today));
    } else if (preset === '30d') {
      const past = new Date(today.getTime() - 86400000 * 30);
      setDateFrom(toLocalIsoDate(past));
      setDateTo(toLocalIsoDate(today));
    }
  };

  const loadOrders = () => {
    setLoading(true);
    fetchAdminOrders({
      status: statusFilter || undefined,
      search: searchQuery.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    })
      .then((data) => {
        setOrders(data);
        if (selectedOrder) {
          const refreshed = data.find((o) => o._id === selectedOrder._id);
          if (refreshed) setSelectedOrder(refreshed);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, searchQuery, dateFrom, dateTo]);

  const handleStatusChange = async (order: Order, newStatus: OrderStatus) => {
    if (order.status === newStatus) return;
    setUpdatingId(order._id);
    try {
      const updated = await updateAdminOrderStatus(order._id, newStatus);
      setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)));
      if (selectedOrder?._id === order._id) {
        setSelectedOrder(updated);
      }
      const label = STATUS_OPTIONS.find((s) => s.value === newStatus)?.label || newStatus;
      setFeedback(`Pedido #${order.shortId} actualizado a "${label}"`);
      setTimeout(() => setFeedback(null), 3500);
    } catch (err: any) {
      alert(err.message || 'No se pudo actualizar el estado');
    } finally {
      setUpdatingId(null);
    }
  };

  const buildCustomerWhatsAppLink = (order: Order) => {
    const cleanPhone = order.customer.phone.replace(/\D/g, '');
    const phone = cleanPhone.startsWith('54') ? cleanPhone : `549${cleanPhone}`;
    const trackingUrl = `${window.location.origin}/pedido/${order.shortId}`;

    const statusMessages: Record<OrderStatus, string> = {
      pending_payment: `Hola ${order.customer.name}! Te escribimos de *Moldecito* por tu pedido *#${order.shortId}* (${formatCurrency(order.totals.total)}). Te pasamos los datos para confirmar el pago y pasarlo a producción.`,
      paid: `Hola ${order.customer.name}! Confirmamos el pago de tu pedido *#${order.shortId}*. Ya lo agendamos para impresión 3D. Podés seguir el estado acá: ${trackingUrl}`,
      in_production: `Hola ${order.customer.name}! Tu pedido *#${order.shortId}* de *Moldecito* ya está en producción en nuestro taller 3D. Seguilo en vivo acá: ${trackingUrl}`,
      shipped: `Hola ${order.customer.name}! Tu pedido *#${order.shortId}* ya está listo / despachado (${order.shipping.zone}). Seguilo acá: ${trackingUrl}`,
      delivered: `Hola ${order.customer.name}! Tu pedido *#${order.shortId}* figura como entregado. ¡Muchas gracias por elegir *Moldecito*!`,
      cancelled: `Hola ${order.customer.name}, te escribimos de *Moldecito* respecto al pedido *#${order.shortId}*.`,
    };

    return `https://wa.me/${phone}?text=${encodeURIComponent(statusMessages[order.status])}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Seguimiento y Taller
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Gestión de Pedidos ({orders.length})
          </h1>
        </div>

        {feedback && (
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
            <CheckCircle2 size={16} />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          {/* Status Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setStatusFilter('')}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition ${
                statusFilter === ''
                  ? 'bg-[#151515] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Todos
            </button>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition ${
                  statusFilter === opt.value
                    ? 'bg-[#151515] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search input */}
          <div className="relative w-full md:w-72 flex-shrink-0">
            <input
              type="text"
              placeholder="Buscar PED-XXXX, nombre o tel..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value) {
                  setSearchParams({ search: e.target.value });
                } else {
                  setSearchParams({});
                }
              }}
              className="w-full pl-9 pr-8 py-2.5 text-sm rounded-full border border-gray-300 bg-gray-50 focus:bg-white focus:outline-none focus:border-black"
            />
            <Search size={16} className="absolute left-3 top-3 text-gray-400" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchParams({});
                }}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-black"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Date Range Filter Row */}
        <div className="pt-3.5 border-t border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-gray-500 mr-1">
              <Calendar size={14} className="text-[#d84e85]" />
              <span>Fecha:</span>
            </div>

            {[
              { key: 'all', label: 'Todas las fechas' },
              { key: 'today', label: 'Hoy' },
              { key: '7d', label: 'Últimos 7 días' },
              { key: '30d', label: 'Últimos 30 días' },
              { key: 'custom', label: 'Rango personalizado' },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() =>
                  applyDatePreset(p.key as 'all' | 'today' | '7d' | '30d' | 'custom')
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  datePreset === p.key
                    ? 'bg-[#FBE4EE] text-[#d84e85] border border-[#F49BC2]'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200/70'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-gray-500">Desde:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDatePreset('custom');
                  setDateFrom(e.target.value);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-gray-50 focus:bg-white text-xs font-bold text-gray-800 focus:outline-none focus:border-black"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-gray-500">Hasta:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDatePreset('custom');
                  setDateTo(e.target.value);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-gray-50 focus:bg-white text-xs font-bold text-gray-800 focus:outline-none focus:border-black"
              />
            </div>

            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => applyDatePreset('all')}
                className="text-xs font-bold text-[#d84e85] hover:underline px-1"
              >
                Limpiar fecha
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="bg-white p-12 rounded-3xl border border-gray-200/80 text-center text-sm text-gray-500">
          Cargando pedidos...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-gray-200/80 text-center space-y-2">
          <p className="text-base font-bold text-gray-800">No se encontraron pedidos</p>
          <p className="text-sm text-gray-500">
            Probá limpiando los filtros o creá un pedido de prueba desde el Checkout.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const totalUnits = order.items.reduce((acc, i) => acc + i.qty, 0);
            const currentOpt =
              STATUS_OPTIONS.find((s) => s.value === order.status) || STATUS_OPTIONS[0];

            return (
              <div
                key={order._id}
                className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs p-5 sm:p-6 space-y-4 hover:border-[#F49BC2] transition"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b border-gray-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="text-lg sm:text-xl font-extrabold text-[#262124] whitespace-nowrap">
                      #{order.shortId}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold border whitespace-nowrap ${currentOpt.badgeClass}`}
                    >
                      {currentOpt.label}
                    </span>
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString('es-AR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {/* Quick Status Selector + Actions (always single line on desktop, aesthetic stacked layout on mobile) */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                        Cambiar estado:
                      </label>
                      <select
                        value={order.status}
                        disabled={updatingId === order._id}
                        onChange={(e) =>
                          handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        className="flex-1 sm:w-44 text-xs sm:text-sm font-bold px-3 py-2 rounded-xl border border-gray-300 bg-gray-50 hover:bg-white focus:outline-none focus:border-black cursor-pointer"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 sm:flex items-center gap-2">
                      <a
                        href={buildCustomerWhatsAppLink(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap transition"
                      >
                        <MessageCircle size={14} />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => openOrderReceipt(order)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white border border-[#F49BC2]/50 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap transition"
                        title="Descargar o imprimir comprobante / remito del pedido"
                      >
                        <Printer size={14} />
                        <span>Comprobante</span>
                      </button>

                      <Link
                        to={`/pedido/${order.shortId}`}
                        target="_blank"
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-gray-200 hover:border-black text-xs font-bold text-gray-700 whitespace-nowrap transition"
                        title="Ver pantalla pública de seguimiento"
                      >
                        <span>Tracking</span>
                        <ExternalLink size={13} />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Order Details Grid: Customer + Totals */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-sm">
                  {/* Customer & Shipping */}
                  <div className="md:col-span-8 space-y-2.5">
                    <div className="font-extrabold text-base text-gray-900">
                      {order.customer.name}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600 space-y-1.5">
                      <div>📱 {order.customer.phone} • ✉️ {order.customer.email}</div>
                      <div className="flex items-start gap-1.5">
                        <MapPin size={15} className="text-[#d84e85] flex-shrink-0 mt-0.5" />
                        <span>
                          {order.shipping.address}, {order.shipping.city} (CP {order.shipping.zip})
                          <strong className="block text-gray-800">{order.shipping.zone}</strong>
                        </span>
                      </div>
                    </div>
                    {order.notes && (
                      <div className="p-3 rounded-xl bg-[#FBE4EE]/60 border border-[#F49BC2]/40 text-xs sm:text-sm text-[#262124] flex items-start gap-2">
                        <FileText size={15} className="text-[#d84e85] flex-shrink-0 mt-0.5" />
                        <span>
                          <strong>Nota del cliente:</strong> {order.notes}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Totals */}
                  <div className="md:col-span-4 bg-[#fbf8f9] p-4 rounded-2xl border border-gray-100 flex flex-col justify-between space-y-2 text-xs sm:text-sm">
                    <div className="space-y-1">
                      <div className="flex justify-between text-gray-600">
                        <span>Subtotal ({totalUnits} u.):</span>
                        <span>{formatCurrency(order.totals.subtotal)}</span>
                      </div>
                      {order.totals.discount > 0 && (
                        <div className="flex justify-between text-[#d84e85] font-bold">
                          <span>Desc. cantidad:</span>
                          <span>-{formatCurrency(order.totals.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-gray-600">
                        <span>Envío:</span>
                        <span>
                          {order.totals.shipping === 0
                            ? 'Gratis'
                            : formatCurrency(order.totals.shipping)}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-[#262124] pt-2 border-t border-gray-200">
                      <span>Total:</span>
                      <span>{formatCurrency(order.totals.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Full-Width Collapsible Products List (no truncated titles) */}
                <div className="border border-gray-200/80 rounded-2xl overflow-hidden bg-gray-50/50">
                  <button
                    type="button"
                    onClick={() => toggleOrderItems(order._id)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-gray-100/70 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
                        <Package size={15} />
                      </div>
                      <span className="text-xs sm:text-sm font-extrabold text-[#262124] uppercase tracking-wider">
                        Productos del pedido ({totalUnits} moldes en {order.items.length}{' '}
                        {order.items.length === 1 ? 'item' : 'items'})
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#d84e85]">
                      <span>
                        {expandedOrders[order._id] ? 'Ocultar lista' : 'Ver lista completa'}
                      </span>
                      <ChevronDown
                        size={17}
                        className={`transition-transform duration-200 ${
                          expandedOrders[order._id] ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {expandedOrders[order._id] && (
                    <div className="divide-y divide-gray-200/70 border-t border-gray-200/80 bg-white">
                      {order.items.map((item, idx) => {
                        const effectiveUnit = Math.round(item.lineTotal / item.qty);
                        return (
                          <div
                            key={idx}
                            className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                          >
                            <div className="flex items-start sm:items-center gap-3">
                              <span className="px-2.5 py-1 rounded-lg bg-[#FBE4EE] text-[#d84e85] font-extrabold text-xs sm:text-sm flex-shrink-0">
                                {item.qty} u.
                              </span>
                              <span className="font-bold text-gray-900 leading-snug">
                                {item.name}
                              </span>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-4 pl-11 sm:pl-0 flex-shrink-0">
                              <span className="text-xs text-gray-500 font-medium">
                                {formatCurrency(effectiveUnit)} c/u
                              </span>
                              <span className="font-extrabold text-gray-900 min-w-[80px] text-right">
                                {formatCurrency(item.lineTotal)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
