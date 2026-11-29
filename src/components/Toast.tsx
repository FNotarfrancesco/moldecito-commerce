import React from 'react';
import { CheckCircle2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function Toast() {
  const { toast, itemCount, openDrawer } = useCart();

  if (!toast) return null;

  return (
    <div className="fixed bottom-5 inset-x-4 sm:inset-x-auto sm:right-6 z-50 flex justify-center sm:justify-end pointer-events-none">
      <div className="pointer-events-auto bg-[#262124] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center justify-between gap-4 border border-[#F49BC2]/40 text-xs sm:text-sm font-semibold max-w-md w-full sm:w-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2 size={19} className="text-[#F49BC2] flex-shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
        <button
          type="button"
          onClick={openDrawer}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F49BC2] hover:bg-[#e06c9f] text-white text-xs font-extrabold uppercase tracking-wider flex-shrink-0 transition"
        >
          <ShoppingBag size={13} />
          <span>Ver bolsa ({itemCount})</span>
        </button>
      </div>
    </div>
  );
}

