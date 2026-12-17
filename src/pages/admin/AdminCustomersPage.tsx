import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Download,
  MessageCircle,
  Mail,
  MapPin,
  Award,
  Repeat,
  X,
  Megaphone,
  FileText,
  Printer,
  ExternalLink,
  ShoppingBag,
} from 'lucide-react';
import type { CustomerRecord, Order, OrderStatus } from '../../types';
import { fetchAdminCustomers, fetchCustomerOrderHistory } from '../../lib/adminApi';
import { formatCurrency } from '../../lib/orderUtils';
import { openOrderReceipt } from '../../lib/receiptPrinter';

const STATUS_BADGES: Record<OrderStatus, { label: string; className: string }> = {
  pending_payment: {
    label: 'Pendiente de pago',
    className: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  paid: {
    label: 'Pago confirmado',
    className: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  in_production: {
    label: 'En producción',
    className: 'bg-[#FBE4EE] text-[#d84e85] border-[#F49BC2]',
  },
  shipped: {
    label: 'Enviado / Listo',
    className: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  delivered: {
    label: 'Entregado',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'bg-gray-100 text-gray-600 border-gray-300',
  },
};

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState<'all' | 'recurrent' | 'wholesale'>('all');
  const [promoTemplate, setPromoTemplate] = useState(
    'Hola {nombre}! Te escribimos de *Moldecito* para contarte que lanzamos nuevos diseños y ofertas especiales en nuestro catálogo web. Mirá todas las novedades acá: ' +
      window.location.origin
  );
  const [showPromoEditor, setShowPromoEditor] = useState(false);

  // Selected Customer History Modal state
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchAdminCustomers({
      search: search.trim() || undefined,
      segment,
    })
      .then(setCustomers)
      .finally(() => setLoading(false));
  }, [search, segment]);

  // Lock background scroll when customer history modal is open
  useEffect(() => {
    if (selectedCustomer) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedCustomer]);

  const openCustomerHistory = (customer: CustomerRecord) => {
    setSelectedCustomer(customer);
    setLoadingHistory(true);
    fetchCustomerOrderHistory(customer.email, customer.phone)
      .then(setCustomerOrders)
      .finally(() => setLoadingHistory(false));
  };

  const totalCustomers = customers.length;
  const recurrentCount = customers.filter((c) => c.ordersCount >= 2).length;
  const wholesaleCount = customers.filter((c) => c.totalSpent >= 50000).length;
  const totalHistoricalSpent = customers.reduce((acc, c) => acc + c.totalSpent, 0);

  const handleExportCustomersCsv = () => {
    const headers = [
      'Nombre',
      'Email',
      'Telefono WhatsApp',
      'Direccion',
      'Localidad',
      'Codigo Postal',
      'Zona',
      'Pedidos Confirmados',
      'Total Comprado ARS',
      'Ultimo Pedido',
      'Fecha Ultima Compra',
    ];

    const escapeCell = (val: string | number) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const lines = [headers.join(';')];
    for (const c of customers) {
      lines.push(
        [
          escapeCell(c.name),
          escapeCell(c.email),
          escapeCell(c.phone),
          escapeCell(c.address),
          escapeCell(c.city),
          escapeCell(c.zip),
          escapeCell(c.zone),
          escapeCell(c.ordersCount),
          escapeCell(c.totalSpent),
          escapeCell(c.lastOrderShortId),
          escapeCell(new Date(c.lastOrderAt).toLocaleDateString('es-AR')),
        ].join(';')
      );
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moldecito-clientes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildPromoWhatsAppUrl = (customer: CustomerRecord) => {
    const cleanPhone = customer.phone.replace(/\D/g, '');
    const phone = cleanPhone.startsWith('54') ? cleanPhone : `549${cleanPhone}`;
    const firstName = customer.name.split(' ')[0] || customer.name;
    const personalized = promoTemplate.replace(/\{nombre\}/gi, firstName);
    return `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`;
  };

  const buildPromoMailtoUrl = (customer: CustomerRecord) => {
    const firstName = customer.name.split(' ')[0] || customer.name;
    const personalized = promoTemplate
      .replace(/\{nombre\}/gi, firstName)
      .replace(/\*/g, '');
    const subject = encodeURIComponent('Novedades y descuentos especiales en Moldecito');
    const body = encodeURIComponent(personalized);
    return `mailto:${customer.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Base de Contactos y Fidelización
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Clientes Registrados ({totalCustomers})
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Tocá cualquier cliente para ver su ficha, historial y comprobantes.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setShowPromoEditor(!showPromoEditor)}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white border border-[#F49BC2]/50 text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap transition shadow-2xs"
          >
            <Megaphone size={16} />
            <span>Configurar Mensaje de Promo</span>
          </button>

          <button
            type="button"
            onClick={handleExportCustomersCsv}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#151515] hover:bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap transition shadow-xs"
          >
            <Download size={16} />
            <span>Exportar Clientes (Excel CSV)</span>
          </button>
        </div>
      </div>

      {/* Editable Promo Message Banner */}
      {showPromoEditor && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border-2 border-[#F49BC2] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#262124]">
                Plantilla de Mensaje para Promociones (WhatsApp y Email)
              </h3>
              <p className="text-xs text-gray-500">
                Usá <code>{'{nombre}'}</code> para que se reemplace automáticamente por el nombre de cada cliente al tocar &ldquo;WhatsApp&rdquo; o &ldquo;Email&rdquo;.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPromoEditor(false)}
              className="p-1 text-gray-400 hover:text-black"
            >
              <X size={18} />
            </button>
          </div>
          <textarea
            rows={3}
            value={promoTemplate}
            onChange={(e) => setPromoTemplate(e.target.value)}
            className="w-full p-3.5 text-sm rounded-2xl border border-gray-300 focus:outline-none focus:border-black"
          />
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-gray-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Total Clientes
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
              {totalCustomers}
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-gray-100 text-gray-800 flex items-center justify-center">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-[#F49BC2]/50 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
              Mayoristas (+$50.000)
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
              {wholesaleCount}
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center">
            <Award size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-emerald-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Total Histórico Confirmado
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
              {formatCurrency(totalHistoricalSpent)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Repeat size={20} />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: 'Todos los clientes' },
            { key: 'wholesale', label: 'Mayoristas (+$50.000)' },
            { key: 'recurrent', label: `Frecuentes (2+ pedidos: ${recurrentCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSegment(tab.key as 'all' | 'recurrent' | 'wholesale')}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
                segment === tab.key
                  ? 'bg-[#151515] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Buscar nombre, email, tel o ciudad..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2.5 text-sm rounded-full border border-gray-300 bg-gray-50 focus:bg-white focus:outline-none focus:border-black"
          />
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-black"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Cargando base de clientes...
          </div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-base font-bold text-gray-800">
              No se encontraron clientes con ese filtro
            </p>
            <p className="text-sm text-gray-500">
              Los clientes se agregan automáticamente cada vez que ingresan un pedido en el Checkout.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-xs font-extrabold uppercase tracking-wider text-gray-500 bg-gray-50/60">
                  <th className="py-3.5 px-5">Cliente</th>
                  <th className="py-3.5 px-5">Contacto</th>
                  <th className="py-3.5 px-5">Localidad / Zona</th>
                  <th className="py-3.5 px-5 text-center">Pedidos</th>
                  <th className="py-3.5 px-5">Total Comprado</th>
                  <th className="py-3.5 px-5 text-right">Acciones / Promo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {customers.map((customer) => {
                  const isWholesale = customer.totalSpent >= 50000;
                  const isRecurrent = customer.ordersCount >= 2;

                  return (
                    <tr
                      key={customer._id}
                      onClick={() => openCustomerHistory(customer)}
                      className="hover:bg-[#FBE4EE]/25 transition cursor-pointer"
                    >
                      <td className="py-4 px-5">
                        <div className="font-extrabold text-gray-900 hover:text-[#d84e85] transition">
                          {customer.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {isWholesale && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FBE4EE] text-[#d84e85] text-[10px] font-extrabold uppercase">
                              Mayorista
                            </span>
                          )}
                          {isRecurrent && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase">
                              Frecuente
                            </span>
                          )}
                          <span className="text-xs text-gray-400">
                            Último: #{customer.lastOrderShortId}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-xs sm:text-sm space-y-0.5">
                        <div className="font-semibold text-gray-800">{customer.phone}</div>
                        <div className="text-gray-500">{customer.email}</div>
                      </td>

                      <td className="py-4 px-5 text-xs text-gray-600">
                        <div className="flex items-center gap-1 font-bold text-gray-800">
                          <MapPin size={13} className="text-[#d84e85] flex-shrink-0" />
                          <span>
                            {customer.city} (CP {customer.zip})
                          </span>
                        </div>
                        <div className="text-gray-500 line-clamp-1 max-w-[220px]">
                          {customer.zone}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-center">
                        <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-gray-100 text-gray-800 text-xs font-extrabold">
                          {customer.ordersCount}
                        </span>
                        {(customer.pendingOrdersCount ?? 0) > 0 && (
                          <span className="block text-[11px] font-bold text-amber-700 mt-1 whitespace-nowrap">
                            +{customer.pendingOrdersCount} pend.
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="font-extrabold text-gray-900">
                          {formatCurrency(customer.totalSpent)}
                        </div>
                        {customer.totalSpent === 0 && (customer.pendingOrdersCount ?? 0) > 0 && (
                          <span className="text-[11px] font-semibold text-amber-700 block">
                            Esperando pago
                          </span>
                        )}
                      </td>

                      <td
                        className="py-4 px-5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openCustomerHistory(customer)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white border border-[#F49BC2]/50 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap transition"
                            title="Ver ficha completa e historial de pedidos"
                          >
                            <FileText size={14} />
                            <span>Historial</span>
                          </button>

                          <a
                            href={buildPromoWhatsAppUrl(customer)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap transition"
                            title="Enviar promoción por WhatsApp"
                          >
                            <MessageCircle size={14} />
                            <span>WhatsApp</span>
                          </a>

                          <a
                            href={buildPromoMailtoUrl(customer)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 hover:border-black text-gray-700 hover:text-black text-xs font-bold uppercase tracking-wider whitespace-nowrap transition"
                            title="Enviar promoción por Email"
                          >
                            <Mail size={14} />
                            <span>Email</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Profile & Order History Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setSelectedCustomer(null)}
          />

          <div className="relative bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <span className="text-xs font-extrabold tracking-[0.2em] text-[#e06c9f] uppercase block">
                  Ficha del Cliente
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#262124] mt-0.5">
                  {selectedCustomer.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 text-gray-400 hover:text-black rounded-full"
              >
                <X size={22} />
              </button>
            </div>

            {/* Customer Contact & Metrics Summary */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 p-4 rounded-2xl bg-[#fbf8f9] border border-gray-200/70 space-y-2 text-xs sm:text-sm">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
                  Datos de Contacto y Entrega
                </div>
                <div>
                  <strong>WhatsApp:</strong> {selectedCustomer.phone}
                </div>
                <div>
                  <strong>Email:</strong> {selectedCustomer.email}
                </div>
                <div>
                  <strong>Dirección:</strong> {selectedCustomer.address}, {selectedCustomer.city} (CP{' '}
                  {selectedCustomer.zip})
                </div>
                <div>
                  <strong>Zona:</strong> {selectedCustomer.zone}
                </div>
              </div>

              <div className="md:col-span-5 p-4 rounded-2xl bg-[#FBE4EE]/55 border border-[#F49BC2]/45 flex flex-col justify-between space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
                  Resumen Histórico
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/30">
                    <div className="text-xs text-gray-500 font-bold">Pedidos Pagados</div>
                    <div className="text-xl font-extrabold text-[#262124]">
                      {selectedCustomer.ordersCount}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/30">
                    <div className="text-xs text-gray-500 font-bold">Total Confirmado</div>
                    <div className="text-xl font-extrabold text-[#d84e85]">
                      {formatCurrency(selectedCustomer.totalSpent)}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a
                    href={buildPromoWhatsAppUrl(selectedCustomer)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider transition"
                  >
                    <MessageCircle size={14} />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={buildPromoMailtoUrl(selectedCustomer)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white border border-gray-300 hover:border-black text-gray-800 text-xs font-bold uppercase tracking-wider transition"
                  >
                    <Mail size={14} />
                    <span>Email</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Customer Orders History List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-extrabold text-[#262124] flex items-center gap-2">
                  <ShoppingBag size={17} className="text-[#d84e85]" />
                  <span>Historial de Pedidos ({customerOrders.length})</span>
                </h3>
              </div>

              {loadingHistory ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  Cargando historial de pedidos...
                </div>
              ) : customerOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500 bg-gray-50 rounded-2xl">
                  No se encontraron pedidos para este cliente.
                </div>
              ) : (
                <div className="space-y-3">
                  {customerOrders.map((ord) => {
                    const badge =
                      STATUS_BADGES[ord.status] || STATUS_BADGES.pending_payment;
                    const totalUnits = ord.items.reduce((acc, i) => acc + i.qty, 0);

                    return (
                      <div
                        key={ord._id}
                        className="p-4 sm:p-5 rounded-2xl border border-gray-200/80 bg-white space-y-3 hover:border-[#F49BC2] transition"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-extrabold text-base text-[#262124]">
                              #{ord.shortId}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(ord.createdAt).toLocaleDateString('es-AR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openOrderReceipt(ord)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white text-xs font-extrabold uppercase tracking-wider transition"
                            >
                              <Printer size={13} />
                              <span>Imprimir Comprobante</span>
                            </button>

                            <Link
                              to={`/pedido/${ord.shortId}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 hover:border-black text-xs font-bold text-gray-700 transition"
                            >
                              <span>Tracking</span>
                              <ExternalLink size={12} />
                            </Link>
                          </div>
                        </div>

                        {/* Items in this order */}
                        <div className="space-y-1.5">
                          {ord.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-xs sm:text-sm bg-gray-50 px-3 py-1.5 rounded-lg gap-2"
                            >
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-[#FBE4EE] text-[#d84e85] font-extrabold text-xs">
                                  {item.qty} u.
                                </span>
                                <span className="font-bold text-gray-900">
                                  {item.name}
                                </span>
                              </div>
                              <span className="font-extrabold text-gray-900 flex-shrink-0">
                                {formatCurrency(item.lineTotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {ord.notes && (
                          <div className="text-xs text-gray-600 bg-[#fbf8f9] px-3 py-2 rounded-lg border border-gray-100">
                            <strong>Nota del pedido:</strong> {ord.notes}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs sm:text-sm">
                          <span className="text-gray-500 font-semibold">
                            {totalUnits} moldes • Envío:{' '}
                            {ord.totals.shipping === 0
                              ? 'Gratis'
                              : formatCurrency(ord.totals.shipping)}
                          </span>
                          <span className="text-base font-extrabold text-[#262124]">
                            Total: {formatCurrency(ord.totals.total)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-6 py-2.5 rounded-full bg-[#151515] hover:bg-black text-white text-xs font-bold uppercase tracking-wider"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
