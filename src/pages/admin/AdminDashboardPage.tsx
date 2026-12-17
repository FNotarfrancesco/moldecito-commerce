import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  Hammer,
  CheckCircle2,
  ArrowRight,
  Package,
  Settings,
} from 'lucide-react';
import type { Order, Product } from '../../types';
import { fetchAdminOrders, fetchAdminProducts } from '../../lib/adminApi';
import { formatCurrency } from '../../lib/orderUtils';

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  pending_payment: {
    label: 'Pendiente de pago',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  paid: {
    label: 'Pago confirmado',
    className: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  in_production: {
    label: 'En producción (3D)',
    className: 'bg-[#FBE4EE] text-[#d84e85] border-[#F49BC2]',
  },
  shipped: {
    label: 'Enviado / Listo',
    className: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  delivered: {
    label: 'Entregado',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'bg-gray-100 text-gray-600 border-gray-200',
  },
};

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAdminOrders(), fetchAdminProducts()])
      .then(([o, p]) => {
        setOrders(o);
        setProducts(p);
      })
      .finally(() => setLoading(false));
  }, []);

  const pendingOrders = orders.filter((o) => o.status === 'pending_payment');
  const inProductionOrders = orders.filter(
    (o) => o.status === 'paid' || o.status === 'in_production'
  );
  const confirmedRevenue = orders
    .filter((o) => o.status !== 'pending_payment' && o.status !== 'cancelled')
    .reduce((acc, o) => acc + o.totals.total, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Vista General
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Resumen de Moldecito
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/productos"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white border border-[#F49BC2]/50 text-xs sm:text-sm font-extrabold uppercase tracking-wider transition shadow-2xs"
          >
            <Package size={16} />
            <span>Gestionar Productos ({products.length})</span>
          </Link>
          <Link
            to="/admin/ordenes"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#151515] hover:bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition shadow-xs"
          >
            <ShoppingBag size={16} />
            <span>Ver todos los pedidos</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Pedidos Totales
            </span>
            <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-800 flex items-center justify-center">
              <ShoppingBag size={19} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#262124]">{orders.length}</div>
          <p className="text-xs text-gray-500">Recibidos por la web y WhatsApp</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-amber-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
              Esperando Pago
            </span>
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock size={19} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#262124]">{pendingOrders.length}</div>
          <p className="text-xs text-gray-500">Para confirmar seña o transferencia</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-[#F49BC2]/50 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
              En Taller / Producción
            </span>
            <div className="w-10 h-10 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center">
              <Hammer size={19} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#262124]">{inProductionOrders.length}</div>
          <p className="text-xs text-gray-500">Pagados o imprimiéndose en 3D</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-emerald-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Ventas Confirmadas
            </span>
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 size={19} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#262124]">
            {formatCurrency(confirmedRevenue)}
          </div>
          <p className="text-xs text-gray-500">Excluye pendientes de pago</p>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#262124]">Últimos Pedidos</h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Cambiá el estado de cada pedido para que el cliente lo vea en &ldquo;Seguir mi Pedido&rdquo;.
            </p>
          </div>
          <Link
            to="/admin/ordenes"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#d84e85] hover:underline"
          >
            <span>Gestionar todos</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Cargando pedidos...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">No hay pedidos registrados.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-xs font-extrabold uppercase tracking-wider text-gray-500 bg-gray-50/60">
                  <th className="py-3.5 px-5">Código</th>
                  <th className="py-3.5 px-5">Cliente</th>
                  <th className="py-3.5 px-5">Unidades</th>
                  <th className="py-3.5 px-5">Total</th>
                  <th className="py-3.5 px-5">Estado</th>
                  <th className="py-3.5 px-5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {orders.slice(0, 6).map((order) => {
                  const totalUnits = order.items.reduce((acc, i) => acc + i.qty, 0);
                  const badge = STATUS_BADGES[order.status] || STATUS_BADGES.pending_payment;
                  return (
                    <tr key={order._id} className="hover:bg-gray-50/60 transition">
                      <td className="py-4 px-5 font-extrabold text-[#262124]">#{order.shortId}</td>
                      <td className="py-4 px-5">
                        <div className="font-bold text-gray-900">{order.customer.name}</div>
                        <div className="text-xs text-gray-500">{order.shipping.city}</div>
                      </td>
                      <td className="py-4 px-5 font-semibold text-gray-700">{totalUnits} moldes</td>
                      <td className="py-4 px-5 font-extrabold text-gray-900">
                        {formatCurrency(order.totals.total)}
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <Link
                          to={`/admin/ordenes?search=${order.shortId}`}
                          className="text-xs font-extrabold text-[#d84e85] hover:underline"
                        >
                          Ver / Cambiar estado →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/admin/productos"
          className="bg-white p-6 rounded-3xl border border-gray-200/80 hover:border-[#F49BC2] transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center">
              <Package size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#262124] group-hover:text-[#d84e85] transition">
                Catálogo de Productos ({products.length})
              </h3>
              <p className="text-xs sm:text-sm text-gray-500">
                Agregar nuevos moldes, editar precios, fotos o pausar stock
              </p>
            </div>
          </div>
          <ArrowRight size={18} className="text-gray-400 group-hover:text-[#d84e85] transition" />
        </Link>

        <Link
          to="/admin/configuracion"
          className="bg-white p-6 rounded-3xl border border-gray-200/80 hover:border-[#F49BC2] transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center">
              <Settings size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#262124] group-hover:text-[#d84e85] transition">
                Zonas de Envío y Precios Mayoristas
              </h3>
              <p className="text-xs sm:text-sm text-gray-500">
                Actualizar costos de envío, monto de envío gratis y WhatsApp
              </p>
            </div>
          </div>
          <ArrowRight size={18} className="text-gray-400 group-hover:text-[#d84e85] transition" />
        </Link>
      </div>
    </div>
  );
}
