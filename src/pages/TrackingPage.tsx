import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { Order, OrderStatus } from '../types';
import { fetchOrderTracking } from '../lib/api';
import { formatCurrency } from '../lib/orderUtils';

const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'pending_payment', label: 'Esperando Pago' },
  { key: 'paid', label: 'Pago Confirmado' },
  { key: 'in_production', label: 'En Producción' },
  { key: 'shipped', label: 'Enviado' },
  { key: 'delivered', label: 'Entregado' },
];

export default function TrackingPage() {
  const { shortId } = useParams<{ shortId: string }>();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState(shortId || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(Boolean(shortId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shortId) {
      setOrder(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    fetchOrderTracking(shortId)
      .then((data) => {
        if (!data) {
          setError(`No encontramos el pedido "${shortId}". Verificá que el código sea correcto.`);
          setOrder(null);
        } else {
          setOrder(data);
        }
      })
      .catch(() => {
        setError('Error al consultar el estado del pedido.');
      })
      .finally(() => setLoading(false));
  }, [shortId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/pedido/${encodeURIComponent(searchInput.trim().toUpperCase())}`);
    }
  };

  const getStepIndex = (status?: OrderStatus) => {
    if (!status) return 0;
    if (status === 'cancelled') return -1;
    const idx = STATUS_STEPS.findIndex((s) => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const currentStepIdx = getStepIndex(order?.status);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center space-y-2.5">
        <span className="text-xs sm:text-sm font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
          Estado en tiempo real
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Seguimiento de Pedido
        </h1>
        <p className="text-sm sm:text-base text-gray-600 max-w-md mx-auto">
          Ingresá el código de tu pedido para ver en qué etapa se encuentra.
        </p>

        <form onSubmit={handleSearchSubmit} className="max-w-md mx-auto flex gap-2.5 pt-3">
          <input
            type="text"
            placeholder="Ej: PED-8492L"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            className="flex-1 px-5 py-3 rounded-full border border-gray-300 text-base font-bold focus:outline-none focus:border-black"
          />
          <button
            type="submit"
            className="px-7 py-3 bg-[#151515] text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-full hover:bg-black transition"
          >
            Buscar
          </button>
        </form>
      </div>

      {loading && (
        <div className="py-12 text-center text-sm sm:text-base text-gray-500 font-medium">
          Consultando estado de tu pedido...
        </div>
      )}

      {error && !loading && (
        <div className="p-5 rounded-2xl bg-[#FBE4EE]/55 border border-[#F49BC2]/40 text-center text-sm sm:text-base text-gray-800 font-medium">
          {error}
        </div>
      )}

      {order && !loading && (
        <div className="space-y-8 animate-fadeIn">
          {/* Header */}
          <div className="border-b border-gray-100 pb-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Código de Pedido</span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">#{order.shortId}</h2>
            </div>
            <span className="text-xs sm:text-sm font-extrabold px-4 py-1.5 bg-[#FBE4EE] text-[#d84e85] rounded-full">
              {order.status === 'pending_payment' && 'Pendiente de pago'}
              {order.status === 'paid' && 'Pago confirmado'}
              {order.status === 'in_production' && 'En producción'}
              {order.status === 'shipped' && 'Enviado'}
              {order.status === 'delivered' && 'Entregado'}
              {order.status === 'cancelled' && 'Cancelado'}
            </span>
          </div>

          {/* Horizontal Timeline Stepper */}
          {order.status !== 'cancelled' && (
            <div className="py-4 px-1 sm:px-4">
              <div className="relative">
                {/* Base gray connecting line between center of first col (10%) and last col (90%) */}
                <div className="absolute top-3.5 sm:top-4 left-[10%] right-[10%] h-1.5 bg-gray-200 rounded-full">
                  {/* Active pink progress fill extending through current node + halfway into next segment */}
                  <div
                    className="h-full bg-[#ef538a] rounded-full transition-all duration-500"
                    style={{
                      width: `${
                        currentStepIdx >= STATUS_STEPS.length - 1
                          ? 100
                          : Math.min(100, currentStepIdx * 25 + 12.5)
                      }%`,
                    }}
                  />
                </div>

                {/* 5 Columns for the 5 steps */}
                <div className="relative z-10 grid grid-cols-5">
                  {STATUS_STEPS.map((step, idx) => {
                    const isCompleted = idx <= currentStepIdx;
                    const isCurrent = idx === currentStepIdx;

                    return (
                      <div key={step.key} className="flex flex-col items-center text-center px-1">
                        {/* Node Circle */}
                        <div
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                            isCurrent
                              ? 'bg-[#ef538a] text-white ring-4 ring-[#F49BC2]/55 shadow-xs'
                              : isCompleted
                              ? 'bg-[#ef538a] text-white'
                              : 'bg-gray-200 text-transparent'
                          }`}
                        >
                          {isCompleted && <Check size={15} strokeWidth={3} />}
                        </div>

                        {/* Label */}
                        <span
                          className={`mt-3 text-[11px] sm:text-sm leading-tight max-w-[92px] ${
                            isCurrent
                              ? 'font-extrabold text-[#b83268]'
                              : isCompleted
                              ? 'font-semibold text-gray-900'
                              : 'font-medium text-gray-400'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Items */}
          <div className="bg-[#fbf8f9] rounded-3xl p-6 sm:p-7 space-y-4 border border-gray-100">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-900 border-b border-gray-200/70 pb-2.5">
              Productos del Pedido
            </h3>

            <div className="divide-y divide-gray-200/70">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between text-sm sm:text-base gap-4">
                  <div>
                    <span className="font-bold text-gray-900 block">{item.name}</span>
                    <span className="text-xs sm:text-sm text-gray-600">{item.qty} uds × {formatCurrency(item.unitPrice)}</span>
                  </div>
                  <span className="font-extrabold text-gray-900 flex-shrink-0">{formatCurrency(item.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-gray-200/70 space-y-2 text-sm text-gray-700">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(order.totals.subtotal)}</span>
              </div>
              {order.totals.discount > 0 && (
                <div className="flex justify-between text-[#d84e85] font-extrabold">
                  <span>Ahorro por cantidad</span>
                  <span>-{formatCurrency(order.totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Envío</span>
                <span className="font-semibold">{order.totals.shipping === 0 ? 'Gratis' : formatCurrency(order.totals.shipping)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-gray-900 text-base sm:text-lg pt-2.5 border-t border-gray-200/70">
                <span>Total</span>
                <span>{formatCurrency(order.totals.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
