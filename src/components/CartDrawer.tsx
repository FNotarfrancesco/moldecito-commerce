import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency, getEffectiveUnitPrice, getStandardPriceScale } from '../lib/orderUtils';

export default function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    removeItem,
    updateQty,
    totals,
    settings,
    selectedZone,
    setSelectedZone,
  } = useCart();
  const navigate = useNavigate();

  // Lock background page scroll while cart drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isDrawerOpen]);

  if (!isDrawerOpen) return null;

  const totalCartQty = items.reduce((acc, i) => acc + i.qty, 0);
  const priceScale = getStandardPriceScale();

  const handleCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop extended 160px past top & bottom without overflow-hidden clipping */}
      <div
        className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={closeDrawer}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10 z-10">
        <div className="relative w-screen max-w-md bg-white shadow-[0_160px_0_0_#ffffff,0_25px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col overscroll-contain after:content-[''] after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-white">
          {/* Header */}
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-extrabold uppercase tracking-wider text-gray-900">
              Bolsa de Compras ({totalCartQty})
            </h2>
            <button
              type="button"
              onClick={closeDrawer}
              className="p-1.5 text-gray-500 hover:text-black transition"
              aria-label="Cerrar"
            >
              <X size={22} />
            </button>
          </div>

          {/* Items or Empty State */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <p className="text-base text-gray-600">Tu bolsa está vacía.</p>
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate('/catalogo');
                  }}
                  className="px-7 py-3.5 border border-black text-black text-xs sm:text-sm font-bold uppercase tracking-wider rounded-full hover:bg-black hover:text-white transition"
                >
                  Ver Catálogo
                </button>
              </div>
            ) : (
              <>
                {/* Combo Progress Banner */}
                <div className="p-3.5 rounded-2xl bg-[#FBE4EE]/75 border border-[#F49BC2]/45 text-sm text-[#262124]">
                  {totalCartQty < 20 ? (
                    <p>
                      ¡Sumá <strong className="text-[#d84e85]">{20 - totalCartQty} moldes más</strong> (de cualquier diseño) para que cada uno te salga <strong>{formatCurrency(priceScale.tier20)}</strong>!
                    </p>
                  ) : totalCartQty < 50 ? (
                    <p>
                      <strong className="text-[#d84e85]">¡Combo 20+ activado ({formatCurrency(priceScale.tier20)} c/u)!</strong> Sumá {50 - totalCartQty} más para bajar a <strong>{formatCurrency(priceScale.tier50)} c/u</strong>.
                    </p>
                  ) : totalCartQty < 80 ? (
                    <p>
                      <strong className="text-[#d84e85]">¡Combo 50+ activado ({formatCurrency(priceScale.tier50)} c/u)!</strong> Sumá {80 - totalCartQty} más para el mejor precio de <strong>{formatCurrency(priceScale.tier80)} c/u</strong>.
                    </p>
                  ) : (
                    <p className="font-bold text-[#d84e85]">
                      ¡Tenés activado el mejor precio mayorista ({formatCurrency(priceScale.tier80)} c/u)!
                    </p>
                  )}
                </div>

                <div className="divide-y divide-gray-100">
                  {items.map((item) => {
                    const itemBreakdown = totals.breakdown.find((b) => b.productId === item.productId);
                    const effectiveUnit = getEffectiveUnitPrice(item.unitPrice, totalCartQty);

                    return (
                      <div key={item.productId} className="py-4 flex gap-3.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-18 h-18 rounded-xl object-cover bg-gray-50 border border-gray-100 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-gray-900 leading-snug line-clamp-2">
                              {item.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeItem(item.productId)}
                              className="text-gray-400 hover:text-black p-1 transition flex-shrink-0"
                              title="Eliminar"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="flex items-baseline gap-2 text-xs sm:text-sm">
                            <span className="font-bold text-gray-700">
                              {formatCurrency(effectiveUnit)} c/u
                            </span>
                            {effectiveUnit < item.unitPrice && (
                              <span className="text-xs text-gray-400 line-through">
                                {formatCurrency(item.unitPrice)}
                              </span>
                            )}
                          </div>

                          {/* Qty & Line Total */}
                          <div className="pt-1 flex items-center justify-between">
                            <div className="inline-flex items-center border border-gray-300 rounded-full bg-white px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => updateQty(item.productId, item.qty - 1)}
                                className="w-7 h-7 flex items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-black"
                                aria-label="Menos"
                              >
                                <Minus size={13} strokeWidth={2.2} />
                              </button>
                              <span className="w-8 text-center text-sm font-extrabold text-gray-900">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQty(item.productId, item.qty + 1)}
                                className="w-7 h-7 flex items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-black"
                                aria-label="Más"
                              >
                                <Plus size={13} strokeWidth={2.2} />
                              </button>
                            </div>

                            <span className="text-sm sm:text-base font-extrabold text-gray-900">
                              {formatCurrency(itemBreakdown?.lineTotal || effectiveUnit * item.qty)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Footer & Totals */}
          {items.length > 0 && (
            <div className="p-5 border-t border-gray-100 bg-white space-y-4">
              {/* Shipping zone select */}
              <div>
                <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1.5">
                  Zona de Envío
                </label>
                <select
                  value={selectedZone?.name || ''}
                  onChange={(e) => {
                    const zone = settings.shippingZones.find((z) => z.name === e.target.value);
                    setSelectedZone(zone);
                  }}
                  className="w-full text-sm p-3 rounded-xl border border-gray-300 bg-gray-50 text-gray-900 font-medium focus:outline-none focus:border-black"
                >
                  {settings.shippingZones.map((z) => (
                    <option key={z.name} value={z.name}>
                      {z.name} ({z.cost === 0 ? 'Gratis' : formatCurrency(z.cost)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Summary lines */}
              <div className="space-y-1.5 text-sm text-gray-700">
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
                <div className="flex justify-between text-lg font-extrabold text-gray-900 pt-2.5 border-t border-gray-100">
                  <span>Total</span>
                  <span>{formatCurrency(totals.total)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full py-4 bg-[#151515] hover:bg-black text-white font-bold text-xs sm:text-sm uppercase tracking-[0.16em] rounded-full transition flex items-center justify-center gap-2 shadow-xs"
                >
                  <span>Iniciar Pedido</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
