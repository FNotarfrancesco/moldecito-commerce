import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ArrowLeft } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency, getEffectiveUnitPrice, getStandardPriceScale } from '../lib/orderUtils';

export default function CartPage() {
  const {
    items,
    removeItem,
    updateQty,
    clearCart,
    totals,
    settings,
    selectedZone,
    setSelectedZone,
  } = useCart();
  const navigate = useNavigate();

  const totalCartQty = items.reduce((acc, i) => acc + i.qty, 0);
  const priceScale = getStandardPriceScale();

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-28 px-4 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Tu bolsa está vacía</h1>
        <p className="text-sm sm:text-base text-gray-600">
          Aún no agregaste productos a tu bolsa.
        </p>
        <div className="pt-2">
          <Link
            to="/catalogo"
            className="inline-block px-8 py-4 bg-[#151515] text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-full hover:bg-black transition"
          >
            Ver Catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex items-end justify-between border-b border-gray-100 pb-4">
        <div className="space-y-1">
          <span className="text-xs sm:text-sm font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Tu Pedido
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Bolsa de Compras ({totalCartQty})
          </h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs sm:text-sm font-semibold text-gray-500 hover:text-black transition"
        >
          Vaciar bolsa
        </button>
      </div>

      {/* Combo Progress Banner */}
      <div className="p-4 rounded-2xl bg-[#FBE4EE]/75 border border-[#F49BC2]/45 text-sm sm:text-base text-[#262124]">
        {totalCartQty < 20 ? (
          <p>
            ¡Sumá <strong className="text-[#d84e85]">{20 - totalCartQty} moldes más</strong> (combinando cualquier diseño) para que cada uno te salga <strong>{formatCurrency(priceScale.tier20)}</strong> en lugar de {formatCurrency(priceScale.tier1)}!
          </p>
        ) : totalCartQty < 50 ? (
          <p>
            <strong className="text-[#d84e85]">¡Combo 20+ activado ({formatCurrency(priceScale.tier20)} c/u)!</strong> Si sumás {50 - totalCartQty} moldes más, cada uno baja a <strong>{formatCurrency(priceScale.tier50)} c/u</strong>.
          </p>
        ) : totalCartQty < 80 ? (
          <p>
            <strong className="text-[#d84e85]">¡Combo 50+ activado ({formatCurrency(priceScale.tier50)} c/u)!</strong> Si sumás {80 - totalCartQty} moldes más, accedés al mejor precio mayorista de <strong>{formatCurrency(priceScale.tier80)} c/u</strong>.
          </p>
        ) : (
          <p className="font-bold text-[#d84e85]">
            ¡Tenés activado el mejor precio mayorista ({formatCurrency(priceScale.tier80)} por molde)!
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Items */}
        <div className="lg:col-span-7 space-y-4">
          <div className="divide-y divide-gray-100 border-b border-gray-100">
            {items.map((item) => {
              const breakdown = totals.breakdown.find((b) => b.productId === item.productId);
              const effectiveUnit = getEffectiveUnitPrice(item.unitPrice, totalCartQty);

              return (
                <div key={item.productId} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-xl object-cover bg-gray-50 border border-gray-100 flex-shrink-0"
                    />
                    <div className="space-y-1">
                      <Link
                        to={`/producto/${item.slug}`}
                        className="font-bold text-base text-gray-900 hover:text-rosa-600 transition line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <div className="flex items-baseline gap-2 text-sm">
                        <span className="font-bold text-gray-700">{formatCurrency(effectiveUnit)} c/u</span>
                        {effectiveUnit < item.unitPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatCurrency(item.unitPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 pl-24 sm:pl-0">
                    <div className="inline-flex items-center border border-gray-300 rounded-full px-2 py-1 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.qty - 1)}
                        className="w-7 h-7 flex items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-black"
                        aria-label="Menos"
                      >
                        <Minus size={14} strokeWidth={2.2} />
                      </button>
                      <span className="w-9 text-center text-sm sm:text-base font-extrabold text-gray-900">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.qty + 1)}
                        className="w-7 h-7 flex items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-black"
                        aria-label="Más"
                      >
                        <Plus size={14} strokeWidth={2.2} />
                      </button>
                    </div>

                    <span className="text-base font-extrabold text-gray-900 min-w-[84px] text-right">
                      {formatCurrency(breakdown?.lineTotal || effectiveUnit * item.qty)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-gray-400 hover:text-black p-1.5 transition"
                      title="Eliminar"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <Link
            to="/catalogo"
            className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-black transition pt-2"
          >
            <ArrowLeft size={16} />
            <span>Seguir sumando modelos</span>
          </Link>
        </div>

        {/* Totals Summary */}
        <div className="lg:col-span-5">
          <div className="bg-[#fbf8f9] rounded-3xl p-6 sm:p-7 space-y-6 border border-gray-100">
            <h3 className="font-extrabold text-base uppercase tracking-wider text-gray-900">
              Resumen de tu Pedido
            </h3>

            {/* Shipping selection */}
            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1.5">
                Zona de Envío o Retiro
              </label>
              <select
                value={selectedZone?.name || ''}
                onChange={(e) => {
                  const zone = settings.shippingZones.find((z) => z.name === e.target.value);
                  setSelectedZone(zone);
                }}
                className="w-full text-sm p-3.5 rounded-xl border border-gray-300 bg-white text-gray-900 font-medium focus:outline-none focus:border-black"
              >
                {settings.shippingZones.map((z) => (
                  <option key={z.name} value={z.name}>
                    {z.name} ({z.cost === 0 ? 'Gratis' : formatCurrency(z.cost)})
                  </option>
                ))}
              </select>
            </div>

            {/* Breakdown */}
            <div className="space-y-2.5 text-sm text-gray-700 border-t border-gray-200/70 pt-4">
              <div className="flex justify-between">
                <span>Subtotal ({totalCartQty} u.)</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-[#d84e85] font-extrabold">
                  <span>Ahorro por cantidad</span>
                  <span>-{formatCurrency(totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Envío</span>
                <span className="font-semibold">{totals.shipping === 0 ? 'Gratis' : formatCurrency(totals.shipping)}</span>
              </div>
              <div className="flex justify-between text-lg sm:text-xl font-extrabold text-gray-900 pt-3 border-t border-gray-200/70">
                <span>Total</span>
                <span>{formatCurrency(totals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-4 bg-[#151515] hover:bg-black text-white font-bold text-xs sm:text-sm uppercase tracking-[0.16em] rounded-full transition flex items-center justify-center gap-2 shadow-xs"
            >
              <span>Continuar con mis datos</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
