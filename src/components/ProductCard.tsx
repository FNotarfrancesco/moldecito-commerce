import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency, getProductOffer } from '../lib/orderUtils';
import { getProductImageUrl } from '../lib/api';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { items, addItem, updateQty } = useCart();
  const categoryName = typeof product.category === 'object' ? product.category.name : 'Cortantes';
  const imageUrl = getProductImageUrl(product.images?.[0]);
  const cartItem = items.find((i) => i.productId === product._id);
  const currentQty = cartItem?.qty || 0;
  const offer = getProductOffer(product);

  return (
    <div className="group h-full flex flex-col justify-between">
      <div className="flex-1 flex flex-col">
        {/* Clean Image Container */}
        <Link
          to={`/producto/${product.slug}`}
          className="relative block aspect-square overflow-hidden rounded-xl bg-gray-50 mb-3"
        >
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />

          {/* Promotional Offer Badge */}
          {offer.hasOffer && (
            <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full bg-[#d84e85] text-white text-xs font-extrabold uppercase tracking-wider shadow-xs">
              -{offer.discountPct}% OFF
            </span>
          )}

          {/* Desktop Quick Add / Inline Stepper on Image Bottom */}
          <div
            className={`absolute inset-x-3 bottom-3 transition-opacity duration-300 hidden sm:block ${
              currentQty > 0 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
            onClick={(e) => e.preventDefault()}
          >
            {currentQty > 0 ? (
              <div className="w-full py-1.5 px-2.5 bg-white/95 backdrop-blur-xs border-2 border-[#F49BC2] rounded-xl shadow-md flex items-center justify-between">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    updateQty(product._id, currentQty - 1);
                  }}
                  className="w-8 h-8 rounded-lg bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#262124] hover:text-white flex items-center justify-center transition"
                  aria-label="Quitar uno"
                >
                  <Minus size={15} strokeWidth={2.4} />
                </button>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#262124]">
                  {currentQty} en bolsa
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    addItem(product, 1);
                  }}
                  className="w-8 h-8 rounded-lg bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#262124] hover:text-white flex items-center justify-center transition"
                  aria-label="Sumar uno"
                >
                  <Plus size={15} strokeWidth={2.4} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  addItem(product, 1);
                }}
                className="w-full py-2.5 bg-white/95 backdrop-blur-xs text-gray-900 hover:bg-black hover:text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition"
              >
                Agregar al Carrito
              </button>
            )}
          </div>
        </Link>

        {/* Product Info */}
        <div className="flex-1 flex flex-col">
          <span className="text-[11px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
            {categoryName}
          </span>
          <Link
            to={`/producto/${product.slug}`}
            className="font-bold text-sm sm:text-[15px] text-[#262124] hover:text-rosa-600 transition line-clamp-2 block leading-snug min-h-[2.65rem]"
          >
            {product.name}
          </Link>
          <div className="mt-auto pt-2 flex flex-wrap items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-black tracking-tight text-[#262124] leading-none">
              {formatCurrency(offer.effectiveBasePrice)}
            </span>
            {offer.hasOffer && (
              <>
                <span className="text-xs sm:text-sm font-semibold text-gray-400 line-through">
                  {formatCurrency(offer.originalPrice)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FBE4EE] text-[#d84e85] text-[11px] font-extrabold leading-none">
                  -{offer.discountPct}%
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Add to Cart / Inline Stepper button */}
      <div className="sm:hidden mt-2.5 pt-1">
        {currentQty > 0 ? (
          <div className="w-full py-1.5 px-2 bg-[#FBE4EE]/80 border border-[#F49BC2] rounded-xl flex items-center justify-between">
            <button
              type="button"
              onClick={() => updateQty(product._id, currentQty - 1)}
              className="w-8 h-8 rounded-lg bg-white text-[#262124] shadow-2xs flex items-center justify-center active:scale-95 transition"
              aria-label="Quitar uno"
            >
              <Minus size={16} strokeWidth={2.4} />
            </button>
            <span className="text-sm font-extrabold text-[#262124]">
              {currentQty} en bolsa
            </span>
            <button
              type="button"
              onClick={() => addItem(product, 1)}
              className="w-8 h-8 rounded-lg bg-white text-[#262124] shadow-2xs flex items-center justify-center active:scale-95 transition"
              aria-label="Sumar uno"
            >
              <Plus size={16} strokeWidth={2.4} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addItem(product, 1)}
            className="w-full py-2.5 bg-gray-100 text-[#262124] text-sm font-bold rounded-xl flex items-center justify-center gap-1.5 active:bg-gray-200 transition"
          >
            <Plus size={16} />
            <span>Agregar</span>
          </button>
        )}
      </div>
    </div>
  );
}
