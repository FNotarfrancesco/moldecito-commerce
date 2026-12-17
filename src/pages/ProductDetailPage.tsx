import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Plus, Minus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '../types';
import { fetchProductBySlug, getProductImageUrl, fetchProducts } from '../lib/api';
import {
  formatCurrency,
  calculateVolumeDiscount,
  getEffectiveUnitPrice,
  getProductOffer,
} from '../lib/orderUtils';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem, settings } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const scrollRelated = (direction: 'left' | 'right') => {
    const container = carouselRef.current;
    if (!container) return;
    const scrollAmount = container.clientWidth * 0.78;
    const maxScroll = container.scrollWidth - container.clientWidth;

    if (direction === 'right') {
      if (container.scrollLeft >= maxScroll - 16) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      }
    } else {
      if (container.scrollLeft <= 16) {
        container.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetchProductBySlug(slug)
      .then((data) => {
        setProduct(data);
        setSelectedImageIdx(0);
        setQty(1);
      })
      .finally(() => setLoading(false));

    fetchProducts({ limit: 12 }).then((res) => {
      setRelated(res.data.filter((p) => p.slug !== slug));
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 animate-pulse space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-square bg-gray-100 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-6 bg-gray-100 rounded w-1/4" />
            <div className="h-10 bg-gray-100 rounded w-3/4" />
            <div className="h-8 bg-gray-100 rounded w-1/3" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-md mx-auto text-center py-24 px-4 space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Producto no encontrado</h2>
        <Link
          to="/catalogo"
          className="inline-block px-6 py-3 border border-gray-900 text-gray-900 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition"
        >
          Volver al Catálogo
        </Link>
      </div>
    );
  }

  const categoryName = typeof product.category === 'object' ? product.category.name : 'Cortantes';
  const offer = getProductOffer(product);
  const discountPct = calculateVolumeDiscount(qty, settings.volumeDiscounts);
  const effectiveUnitPrice = getEffectiveUnitPrice(offer.effectiveBasePrice, qty);
  const lineTotal = effectiveUnitPrice * qty;

  const images = product.images && product.images.length > 0 ? product.images : ['/assets/diseño3.jpeg'];
  const activeImageUrl = getProductImageUrl(images[selectedImageIdx]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-gray-400 uppercase tracking-wider">
        <Link to="/" className="hover:text-black">Inicio</Link>
        <span>/</span>
        <Link to="/catalogo" className="hover:text-black">Catálogo</Link>
        <span>/</span>
        <span className="text-gray-900 font-semibold truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="md:col-span-7 space-y-3">
          <div className="aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
            <img
              src={activeImageUrl}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border transition flex-shrink-0 ${
                    selectedImageIdx === idx ? 'border-black' : 'border-gray-200 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={getProductImageUrl(img, undefined, 150, 150)} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="md:col-span-5 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
                {categoryName}
              </span>
              {offer.hasOffer && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#d84e85] text-white text-[11px] font-extrabold uppercase tracking-wider">
                  -{offer.discountPct}% OFF • En Oferta
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight leading-snug">
              {product.name}
            </h1>
            <div className="pt-2 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-[#262124]">
                {formatCurrency(effectiveUnitPrice)}
              </span>
              {(offer.hasOffer || discountPct > 0 || effectiveUnitPrice < product.basePrice) && (
                <span className="text-base sm:text-lg font-semibold text-gray-400 line-through">
                  {formatCurrency(product.basePrice)}
                </span>
              )}
              {offer.hasOffer && (
                <span className="px-2.5 py-1 rounded-full bg-[#FBE4EE] text-[#d84e85] text-xs font-extrabold">
                  Ahorrás {formatCurrency(product.basePrice - effectiveUnitPrice)} c/u
                </span>
              )}
              <span className="text-xs font-semibold text-gray-500">por unidad</span>
            </div>
          </div>

          {/* Simplified volume discount tiers matching Home */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FBE4EE]/55 border border-[#F49BC2]/35 space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#262124]">
                Cuantos más llevás, más barato te sale cada uno
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                Podés mezclar los diseños que quieras en tu carrito:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  label: 'De 1 a 19 moldes',
                  minQty: 1,
                  active: qty < 20,
                  price: getEffectiveUnitPrice(product.basePrice, 1),
                  savingText: 'Precio individual',
                  highlight: false,
                },
                {
                  label: 'Llevando 20 o más',
                  minQty: 20,
                  active: qty >= 20 && qty < 50,
                  price: getEffectiveUnitPrice(product.basePrice, 20),
                  savingText: `Ahorrás ${formatCurrency(product.basePrice - getEffectiveUnitPrice(product.basePrice, 20))} c/u`,
                  highlight: false,
                },
                {
                  label: 'Llevando 50 o más',
                  minQty: 50,
                  active: qty >= 50 && qty < 80,
                  price: getEffectiveUnitPrice(product.basePrice, 50),
                  savingText: `Ahorrás ${formatCurrency(product.basePrice - getEffectiveUnitPrice(product.basePrice, 50))} c/u`,
                  highlight: false,
                },
                {
                  label: 'Llevando 80 o más',
                  minQty: 80,
                  active: qty >= 80,
                  price: getEffectiveUnitPrice(product.basePrice, 80),
                  savingText: `¡Ahorrás ${formatCurrency(product.basePrice - getEffectiveUnitPrice(product.basePrice, 80))} c/u!`,
                  highlight: true,
                },
              ].map((tier) => (
                <button
                  key={tier.label}
                  type="button"
                  onClick={() => setQty(tier.minQty)}
                  className={`p-3 rounded-xl border text-left transition ${
                    tier.active
                      ? 'bg-white border-[#e06c9f] ring-2 ring-[#F49BC2]/40 shadow-xs'
                      : tier.highlight
                        ? 'bg-[#FBE4EE]/80 border-[#F49BC2]/60 hover:bg-white'
                        : 'bg-white/85 border-white hover:border-[#F49BC2]/50 hover:bg-white'
                  }`}
                >
                  <div className={`text-xs font-bold ${tier.highlight || tier.active ? 'text-[#d84e85]' : 'text-gray-600'}`}>
                    {tier.label}
                  </div>
                  <div className="text-lg sm:text-xl font-extrabold text-[#262124] mt-0.5">
                    {formatCurrency(tier.price)} <span className="text-xs font-semibold text-gray-500">c/u</span>
                  </div>
                  <div className={`text-xs font-bold mt-0.5 ${tier.minQty === 1 ? 'text-gray-400 font-medium' : 'text-[#d84e85]'}`}>
                    {tier.savingText}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Selector + Add Button */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-between border border-gray-300 rounded-full bg-white px-2 py-1.5 min-w-[124px]">
                <button
                  type="button"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="w-8 h-8 flex items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-black transition"
                  aria-label="Menos"
                >
                  <Minus size={15} strokeWidth={2.2} />
                </button>
                <input
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-11 text-center text-sm sm:text-base font-extrabold text-gray-900 bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => setQty(qty + 1)}
                  className="w-8 h-8 flex items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-black transition"
                  aria-label="Más"
                >
                  <Plus size={15} strokeWidth={2.2} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => addItem(product, qty)}
                className="flex-1 py-4 px-5 bg-[#151515] hover:bg-black text-white text-xs sm:text-sm font-bold tracking-[0.14em] uppercase rounded-full transition shadow-xs"
              >
                Agregar al Carrito • {formatCurrency(lineTotal)}
              </button>
            </div>
          </div>

          {/* Description */}
          <div className="pt-4 border-t border-gray-100 space-y-2">
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-gray-900">
              Descripción
            </h3>
            <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Feature list */}
          <div className="pt-2 space-y-2.5 text-sm text-gray-700">
            <div className="flex items-center gap-2.5">
              <Check size={17} className="text-[#d84e85] flex-shrink-0" strokeWidth={2.5} />
              <span>Agarre trasero patentado ergonómico</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Check size={17} className="text-[#d84e85] flex-shrink-0" strokeWidth={2.5} />
              <span>Filo nítido de alta precisión para masa y pasta</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Check size={17} className="text-[#d84e85] flex-shrink-0" strokeWidth={2.5} />
              <span>Envíos a todo el país desde Lomas de Zamora</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products Carousel */}
      {related.length > 0 && (
        <div className="pt-14 border-t border-gray-100 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs sm:text-sm font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
              Seguí armando tu combo
            </span>
            <h2 className="text-[28px] sm:text-3xl font-extrabold tracking-tight text-gray-900">
              También te puede interesar
            </h2>
          </div>

          <div className="relative group/carousel px-2 sm:px-4">
            {/* Left Arrow */}
            <button
              type="button"
              onClick={() => scrollRelated('left')}
              aria-label="Anterior"
              className="absolute -left-2 sm:-left-4 top-[38%] -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center text-gray-800 hover:bg-[#FBE4EE] hover:border-[#F49BC2] hover:text-[#d84e85] transition"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>

            {/* Scrollable Track */}
            <div
              ref={carouselRef}
              className="flex gap-5 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {related.map((p) => (
                <div
                  key={p._id}
                  className="snap-start flex-shrink-0 w-[76%] sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
                >
                  <ProductCard product={p} />
                </div>
              ))}
            </div>

            {/* Right Arrow */}
            <button
              type="button"
              onClick={() => scrollRelated('right')}
              aria-label="Siguiente"
              className="absolute -right-2 sm:-right-4 top-[38%] -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center text-gray-800 hover:bg-[#FBE4EE] hover:border-[#F49BC2] hover:text-[#d84e85] transition"
            >
              <ChevronRight size={22} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
