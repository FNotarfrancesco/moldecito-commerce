import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Award, MessageCircle, Star, ExternalLink, ChevronDown, ShieldCheck } from 'lucide-react';
import type { Product, Category } from '../types';
import { fetchFeaturedProducts, fetchCategories } from '../lib/api';
import { formatCurrency, getStandardPriceScale } from '../lib/orderUtils';
import ProductCard from '../components/ProductCard';

/* Crisp infinite-resolution SVG clouds with clean flat bases and round circular domes */
function CloudSteppedA({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M6 36 A13 12 0 0 1 25 26 A15 14 0 0 1 48 20 A24 23 0 0 1 92 19 A16 15 0 0 1 118 23 A12 11 0 0 1 137 27 A12 11 0 0 1 154 36 Z"
        fill="#FDE6EE"
      />
    </svg>
  );
}

function CloudFlatB({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 38" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M5 35 A13 10 0 0 1 24 28 A13 11 0 0 1 43 23 A19 16 0 0 1 76 21 A11 9 0 0 1 88 20 A24 23 0 0 1 131 20 A16 17 0 0 1 155 35 Z"
        fill="#FDE6EE"
      />
    </svg>
  );
}

function CloudSteppedC({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 38" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M6 34 A14 12 0 0 1 28 24 A25 24 0 0 1 74 20 A19 17 0 0 1 108 24 A16 14 0 0 1 134 34 Z"
        fill="#FDE6EE"
      />
    </svg>
  );
}

function CloudOrganicD({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 46" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M6 42 A14 12 0 0 1 27 32 A18 17 0 0 1 56 23 A26 25 0 0 1 102 21 A19 18 0 0 1 134 26 A14 13 0 0 1 156 31 A13 12 0 0 1 174 42 Z"
        fill="#FDE6EE"
      />
    </svg>
  );
}

export default function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    Promise.all([fetchFeaturedProducts(), fetchCategories()])
      .then(([feat, cats]) => {
        setFeatured(feat);
        setCategories(cats);
      })
      .finally(() => setLoading(false));
  }, []);

  const collectionImages: Record<string, string> = {
    cortantes: 'https://dcdn-us.mitiendanube.com/stores/005/970/560/products/moldecito-360064216-9741a63234799c45b817903179762402-1024-1024.webp',
    sellos: 'https://dcdn-us.mitiendanube.com/stores/005/970/560/products/moldecito-360064506-beed98897ce92051a717903044926535-1024-1024.webp',
    packs: 'https://dcdn-us.mitiendanube.com/stores/005/970/560/products/toy-story-rosa-d72a07a380683aaf6017903039761173-1024-1024.webp',
    herramientas: 'https://dcdn-us.mitiendanube.com/stores/005/970/560/products/d_nq_np_2x_736548-mla115529606077_082026-f-5fa9a9233a9f697a2c17903159208438-1024-1024.webp',
  };

  const meliReviews = [
    {
      product: 'Mundial Argentina x6',
      comment: 'Excelente y que tenga para agarrar el cortante, es genial.',
      image: 'https://http2.mlstatic.com/D_NQ_NP_2X_713361-MLA109735304092_042026-O.webp',
    },
    {
      product: 'Spiderman',
      comment:
        'Excelente calidad y muy buen tamaño. Para hacer galletas grandes y medianas. Y tiene detrás para agarrar y tener un buen manejo al colocar y poder sacar cómodamente!',
      image: 'https://http2.mlstatic.com/D_NQ_NP_2X_906912-MLA116765604927_082026-O.webp',
    },
    {
      product: 'Dinosaurios bebé x6',
      comment: 'Muy bellas. Salen preciosas, el tamaño es lindo.',
      image: 'https://http2.mlstatic.com/D_NQ_NP_2X_637590-MLA110959526289_042026-O.webp',
    },
    {
      product: 'Astronauta y espacio',
      comment:
        'Me gustó el tamaño y el hecho de que es el único cortante que encontré que tiene "agarradera" y facilita el trabajo. Súper recomendable.',
      image: 'https://http2.mlstatic.com/D_NQ_NP_2X_824158-MLA111477236364_052026-O.webp',
    },
    {
      product: 'Animales marinos x8',
      comment:
        'Me encantaron!!! quedan excelentes!! decoré galletitas y la torta!! los nenes estaban felices con las galletitas!!',
      image: 'https://http2.mlstatic.com/D_NQ_NP_2X_709104-MLA106708794400_022026-O.webp',
    },
    {
      product: 'Galletitas famosas',
      comment:
        'Excelentes, las galletitas quedan perfectas! el sello marca muuuy bien! muy conforme con la compra muchas gracias!!!',
      image: '',
    },
    {
      product: 'Varillas niveladoras',
      comment: 'Excelentes. Te solucionan la nivelación de la masa.',
      image: '',
    },
    {
      product: 'Mickey y Minnie',
      comment: 'Son perfectos, con agarre para marcar la figura, muy prácticos.',
      image: '',
    },
  ];

  const faqs = [
    {
      question: '¿Cómo funcionan los precios por cantidad y cómo armo mi combo?',
      answer:
        '1 unidad = 1 cortante + su sello. No hace falta que lleves el kit completo: podés elegir cortantes sueltos de cualquier kit y combinarlos como quieras (por ejemplo, 3 de Toy Story + 2 de Dinosaurios bebé + 5 de Spiderman). Cuantas más unidades sumás en total, más barata te sale cada una: de 1 a 19 u. $2.899 c/u (16% a 26% menos que en Mercado Libre) · de 20 a 49 u. $2.199 c/u (36% menos que en ML) · de 50 a 79 u. $1.999 c/u (42% menos que en ML) · de 80 o más u. $1.699 c/u (51% menos que en ML).',
    },
    {
      question: '¿Cuánto sale el envío y desde qué monto es gratis?',
      answer:
        '¡Tenés ENVÍO GRATIS en todo AMBA comprando desde $60.000! Para pedidos menores a ese monto, enviamos con logística propia en AMBA según tu localidad: Zona Sur cercana (Lomas de Zamora, Lanús, Alte. Brown) $4.610 · CABA, Avellaneda, Quilmes y Esteban Echeverría $7.370 · Resto de GBA (Zona Oeste, Zona Norte, La Plata, Berazategui, Ezeiza, F. Varela, Pilar, Tigre, etc.) $10.250. Al Interior de todo el país enviamos por Correo Argentino.',
    },
    {
      question: '¿Puedo retirar mi pedido gratis en persona?',
      answer:
        '¡Sí, el retiro es 100% gratis! Nuestro taller está en Lomas de Zamora, a dos cuadras de la Municipalidad. Una vez confirmado tu pedido por WhatsApp (11 3154-9457), te pasamos la dirección exacta para que retires.',
    },
    {
      question: '¿Para qué materiales sirven y qué ventaja tiene el agarre trasero?',
      answer:
        'Nuestros cortantes y sellos los diseñamos e imprimimos nosotros en 3D. Sirven para masa de galletitas, fondant, porcelana fría, arcilla, cerámica y más. Todos los sellos incluyen nuestro agarre trasero para que presiones sin lastimarte, cortes y desmoldes sin esfuerzo y tengas máxima precisión en grandes producciones.',
    },
    {
      question: '¿Hacen diseños personalizados o pedidos de más de 100 unidades?',
      answer:
        '¡Sí! Si buscás una temática o personaje que no encontrás en el catálogo, o si necesitás más de 100 unidades para tu emprendimiento o cotillón, escribinos directo por WhatsApp y nuestra área de diseño te asesora.',
    },
  ];

  const thematicCollections = [
    {
      title: 'Cumpleaños',
      subtitle: 'Temáticas para cumples',
      image: '/assets/tema-cumpleanos.jpg',
      link: '/catalogo?search=cumple',
    },
    {
      title: 'Personajes',
      subtitle: 'Películas y dibujos',
      image: '/assets/tema-personajes.jpg',
      link: '/catalogo?search=personajes',
    },
    {
      title: 'Animales',
      subtitle: 'Animales y naturaleza',
      image: '/assets/tema-animales.jpg',
      link: '/catalogo?search=animales',
    },
    {
      title: 'Fútbol',
      subtitle: 'Selección y escudos',
      image: '/assets/tema-futbol.jpg',
      link: '/catalogo?search=futbol',
    },
    {
      title: 'Fechas especiales',
      subtitle: 'Día de la Madre y más',
      image: '/assets/tema-fechas.jpg',
      link: '/catalogo?search=especial',
    },
    {
      title: 'Letras y números',
      subtitle: 'Abecedarios y números',
      image: '/assets/tema-letras.jpg',
      link: '/catalogo?search=letras',
    },
  ];

  const priceScale = getStandardPriceScale();

  return (
    <div className="space-y-16 sm:space-y-20 pb-16">
      {/* Hero Section — 3-Layer Live Illustration (Sky + Infinite Clouds + Foreground Mountains & Arch) */}
      <section className="relative w-full overflow-hidden select-none">
        {/* ================= DESKTOP HERO (1964x1094 Hi-Res Illustration) ================= */}
        <div className="hidden sm:block relative w-full aspect-[1964/1094] bg-[#352627] overflow-hidden">
          {/* Layer 1: Untouched Full-Resolution Base Illustration (100% lossless sky & shadows) */}
          <img
            src="/assets/hero_desktop_noclouds.jpg?v=3"
            alt=""
            className="absolute inset-0 z-0 w-full h-full object-fill pointer-events-none"
          />

          {/* Layer 2A: Upper & Mid Clouds — Medium Speed Loop (100% Vector SVG) */}
          <div className="absolute inset-0 z-10 pointer-events-none flex w-[200%] animate-clouds-medium">
            {[0, 1].map((half) => (
              <div key={half} className="relative w-1/2 h-full">
                <CloudSteppedA className="absolute top-[15.5%] left-[6%] w-[15.2%] h-auto" />
                <CloudFlatB className="absolute top-[11%] left-[74%] w-[15.2%] h-auto" />
                <CloudOrganicD className="absolute top-[21.5%] left-[41%] w-[17.5%] h-auto" />
                <CloudSteppedC className="absolute top-[47.2%] left-[19%] w-[13.2%] h-auto" />
              </div>
            ))}
          </div>

          {/* Layer 2B: Distant & Horizon Clouds — Slow Parallax Loop (100% Vector SVG) */}
          <div className="absolute inset-0 z-10 pointer-events-none flex w-[200%] animate-clouds-slow">
            {[0, 1].map((half) => (
              <div key={half} className="relative w-1/2 h-full">
                <CloudOrganicD className="absolute top-[17.5%] left-[84%] w-[19%] h-auto" />
                <CloudSteppedC className="absolute top-[44.8%] left-[77%] w-[12%] h-auto" />
                <CloudSteppedA className="absolute top-[49.2%] left-[64%] w-[13.5%] h-auto" />
                <CloudFlatB className="absolute top-[33%] left-[2%] w-[13.5%] h-auto" />
              </div>
            ))}
          </div>

          {/* Layer 3: Hi-Res Foreground Cutout ("MOLDECITO" Arch + Cookie Cutter Mountains) */}
          <img
            src="/assets/hero-fg-desktop.png?v=3"
            alt="Moldecito"
            className="absolute inset-0 z-20 w-full h-full object-fill pointer-events-none"
          />

          {/* Layer 4: Compact Text & CTA Button in the dark gap between the Arch and Mountains */}
          <div className="absolute inset-x-0 top-[26.5%] z-30 flex flex-col items-center text-center px-4 pointer-events-none">
            <h1 className="font-fredoka text-lg md:text-xl lg:text-[25px] xl:text-[28px] leading-[1.16] font-semibold text-[#FDE6EE] tracking-wide max-w-md drop-shadow-[0_2px_10px_rgba(40,24,28,0.95)]">
              Diseños pensados para <br />
              tus mejores creaciones.
            </h1>

            <div className="mt-2.5 lg:mt-3.5 pointer-events-auto">
              <Link
                to="/catalogo"
                className="inline-block px-7 lg:px-9 py-2.5 lg:py-3 bg-[#F49BC2] hover:bg-[#eb8ab5] text-white text-[11px] lg:text-xs font-black tracking-[0.18em] uppercase rounded-full transition shadow-[0_6px_20px_rgba(0,0,0,0.45)] drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)] active:scale-95"
              >
                Ver Catálogo
              </Link>
            </div>
          </div>
        </div>

        {/* ================= MOBILE HERO (1340x2400 3x Retina Illustration) ================= */}
        <div className="sm:hidden relative w-full aspect-[1340/2400] bg-[#3C292D] overflow-hidden">
          {/* Layer 1: Base Illustration (100% lossless sky & shadows) */}
          <img
            src="/assets/hero_mobile_noclouds.jpg?v=3"
            alt=""
            className="absolute inset-0 z-0 w-full h-full object-fill pointer-events-none"
          />

          {/* Layer 2A: Upper & Mid Clouds — Medium Speed Loop (100% Vector SVG) */}
          <div className="absolute inset-0 z-10 pointer-events-none flex w-[200%] animate-clouds-medium">
            {[0, 1].map((half) => (
              <div key={half} className="relative w-1/2 h-full">
                <CloudFlatB className="absolute top-[6%] left-[60%] w-[27.5%] h-auto" />
                <CloudSteppedA className="absolute top-[13%] left-[6%] w-[27%] h-auto" />
                <CloudOrganicD className="absolute top-[37.5%] left-[2%] w-[31%] h-auto" />
                <CloudSteppedC className="absolute top-[48.5%] left-[14%] w-[23.5%] h-auto" />
              </div>
            ))}
          </div>

          {/* Layer 2B: Distant & Horizon Clouds — Slow Parallax Loop (100% Vector SVG) */}
          <div className="absolute inset-0 z-10 pointer-events-none flex w-[200%] animate-clouds-slow">
            {[0, 1].map((half) => (
              <div key={half} className="relative w-1/2 h-full">
                <CloudOrganicD className="absolute top-[15.2%] left-[72%] w-[32%] h-auto" />
                <CloudSteppedC className="absolute top-[25.5%] left-[38%] w-[21%] h-auto" />
                <CloudFlatB className="absolute top-[46.8%] left-[73%] w-[21%] h-auto" />
                <CloudSteppedA className="absolute top-[50.2%] left-[61%] w-[23.5%] h-auto" />
              </div>
            ))}
          </div>

          {/* Layer 3: Hi-Res Foreground Cutout ("MOLDECITO" Arch + Cookie Cutter Mountains) */}
          <img
            src="/assets/hero-fg-mobile.png?v=3"
            alt="Moldecito"
            className="absolute inset-0 z-20 w-full h-full object-fill pointer-events-none"
          />

          {/* Layer 4: Compact Text & CTA Button in the dark gap between the Arch and Mountains */}
          <div className="absolute inset-x-0 top-[34%] z-30 flex flex-col items-center text-center px-4 pointer-events-none">
            <h1 className="font-fredoka text-[21px] leading-[1.18] font-semibold text-[#FDE6EE] tracking-wide drop-shadow-[0_2px_10px_rgba(40,24,28,0.95)]">
              Diseños pensados para <br />
              tus mejores creaciones.
            </h1>

            <div className="mt-3 pointer-events-auto">
              <Link
                to="/catalogo"
                className="inline-block px-8 py-3.5 bg-[#F49BC2] hover:bg-[#eb8ab5] text-white text-xs sm:text-sm font-black tracking-[0.18em] uppercase rounded-full transition shadow-[0_6px_20px_rgba(0,0,0,0.45)] drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)] active:scale-95"
              >
                Ver Catálogo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category / Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 space-y-1.5">
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Colecciones
          </span>
          <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight">
            Explorá por Categoría
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/catalogo?category=${cat.slug}`}
              className="group flex flex-col items-center text-center"
            >
              <div className="w-full aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-3 shadow-xs">
                <img
                  src={collectionImages[cat.slug] || '/assets/diseño3.jpeg'}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-gray-900 group-hover:text-rosa-600 transition">
                {cat.name}
              </h3>
              <span className="text-xs sm:text-sm text-gray-500 font-semibold mt-0.5">
                Ver modelos →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Dedicated Protagonist Wholesale / Quantity Pricing Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Armá tu combo a medida
          </span>
          <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight leading-tight">
            Cuantos más llevás, más barato te sale cada uno
          </h2>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            No hace falta que lleves un kit cerrado: podés mezclar diseños sueltos de distintas temáticas como quieras y el descuento se aplica solo en tu carrito.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Tier 1: 1-19 */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-2xs flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Compra individual
              </span>
              <h3 className="text-xl font-extrabold text-[#262124]">
                De 1 a 19 moldes
              </h3>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-[#262124]">{formatCurrency(priceScale.tier1)}</span>
                <span className="text-sm font-semibold text-gray-600">c/u</span>
              </div>
              <p className="text-sm text-gray-600">
                Incluye el cortante + su sello con agarre trasero
              </p>
            </div>
          </div>

          {/* Tier 2: 20+ */}
          <div className="bg-white rounded-3xl p-6 border border-[#F49BC2]/40 shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#e06c9f]">
                Pack Emprendedor
              </span>
              <h3 className="text-xl font-extrabold text-[#262124]">
                Llevando 20 o más
              </h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#262124]">{formatCurrency(priceScale.tier20)}</span>
                <span className="text-sm font-semibold text-gray-600">c/u</span>
                <span className="text-sm text-gray-400 line-through">{formatCurrency(priceScale.tier1)}</span>
              </div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#FBE4EE] text-[#d84e85] text-xs sm:text-sm font-extrabold">
                Ahorrás {formatCurrency(priceScale.tier1 - priceScale.tier20)} por molde
              </span>
            </div>
          </div>

          {/* Tier 3: 50+ */}
          <div className="bg-white rounded-3xl p-6 border border-[#F49BC2]/50 shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#e06c9f]">
                Pack Pastelería
              </span>
              <h3 className="text-xl font-extrabold text-[#262124]">
                Llevando 50 o más
              </h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#262124]">{formatCurrency(priceScale.tier50)}</span>
                <span className="text-sm font-semibold text-gray-600">c/u</span>
                <span className="text-sm text-gray-400 line-through">{formatCurrency(priceScale.tier1)}</span>
              </div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#FBE4EE] text-[#d84e85] text-xs sm:text-sm font-extrabold">
                Ahorrás {formatCurrency(priceScale.tier1 - priceScale.tier50)} por molde
              </span>
            </div>
          </div>

          {/* Tier 4: 80+ (Highlighted Best Value) */}
          <div className="relative bg-[#FBE4EE]/65 rounded-3xl p-6 border-2 border-[#F49BC2] shadow-md flex flex-col justify-between space-y-4">
            <span className="absolute -top-3 right-5 px-3.5 py-0.5 rounded-full bg-[#F49BC2] text-white text-xs font-black uppercase tracking-wider shadow-xs">
              Mejor precio
            </span>
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
                Mayorista y Revendedores
              </span>
              <h3 className="text-xl font-extrabold text-[#262124]">
                Llevando 80 o más
              </h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#262124]">{formatCurrency(priceScale.tier80)}</span>
                <span className="text-sm font-semibold text-gray-700">c/u</span>
                <span className="text-sm text-gray-400 line-through">{formatCurrency(priceScale.tier1)}</span>
              </div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#d84e85] text-white text-xs sm:text-sm font-extrabold">
                ¡Ahorrás {formatCurrency(priceScale.tier1 - priceScale.tier80)} por molde!
              </span>
            </div>
          </div>
        </div>

        <div className="text-center pt-8">
          <Link
            to="/catalogo"
            className="inline-block px-8 py-4 border border-gray-900 text-gray-900 hover:bg-black hover:text-white text-xs sm:text-sm font-bold tracking-[0.16em] uppercase rounded-full transition"
          >
            Armar mi pedido en el catálogo
          </Link>
        </div>
      </section>

      {/* Featured Products Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8 pb-3 border-b border-gray-100">
          <div className="space-y-1.5">
            <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
              Los Favoritos
            </span>
            <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight">
              Más Vendidos
            </h2>
          </div>
          <Link
            to="/catalogo"
            className="text-xs sm:text-sm font-bold tracking-wider uppercase text-gray-700 hover:text-black transition flex items-center gap-1.5"
          >
            <span>Ver todo</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-square bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-8">
            {featured.slice(0, 8).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}

        <div className="text-center pt-10">
          <Link
            to="/catalogo"
            className="inline-block px-8 py-4 border border-gray-900 text-gray-900 hover:bg-black hover:text-white text-xs sm:text-sm font-bold tracking-[0.16em] uppercase rounded-full transition"
          >
            Explorar Todo el Catálogo
          </Link>
        </div>
      </section>

      {/* Shop by Theme / Occasion — "¿Para qué lo necesitás?" */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 space-y-1.5">
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Elegí por temática
          </span>
          <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight">
            ¿Para qué lo necesitás?
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-7">
          {thematicCollections.map((item) => (
            <Link
              key={item.title}
              to={item.link}
              className="group flex flex-col text-left"
            >
              <div className="w-full aspect-[1.08/1] rounded-3xl overflow-hidden bg-[#FBE4EE] mb-3.5 flex items-center justify-center p-2 sm:p-4 transition-shadow duration-300 group-hover:shadow-md">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#262124] group-hover:text-rosa-600 transition leading-snug">
                {item.title}
              </h3>
              <p className="text-sm text-gray-600 font-normal mt-0.5">
                {item.subtitle}
              </p>
            </Link>
          ))}
        </div>

        <div className="text-center pt-10">
          <Link
            to="/catalogo"
            className="inline-block px-8 py-4 border border-gray-900 text-gray-900 hover:bg-black hover:text-white text-xs sm:text-sm font-bold tracking-[0.16em] uppercase rounded-full transition"
          >
            Ver todos los productos
          </Link>
        </div>
      </section>

      {/* Editorial / Brand Differential Section — Agarre Trasero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-[#FBE4EE]/45 border border-[#F49BC2]/25 rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="lg:col-span-6">
            <div className="w-full aspect-[5/4] rounded-2xl overflow-hidden bg-white shadow-xs">
              <img
                src="/assets/mold-hand.jpg"
                alt="Cortante Moldecito con agarre trasero en uso"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
                Nuestro Diferencial
              </span>
              <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight leading-snug">
                Nuestros moldecitos tienen agarre trasero.
              </h2>
            </div>

            <p className="text-base text-gray-700 leading-relaxed">
              Los cortantes con sello llevan un agarre atrás diseñado e impreso en 3D por nuestro equipo para que trabajar con galletitas, fondant, porcelana fría, arcilla o masa sea mucho más fácil, cómodo y seguro.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Más comodidad: Hand + Feather/Leaf */}
              <div className="bg-white p-5 rounded-2xl border border-[#F49BC2]/20 shadow-xs space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
                    <svg viewBox="1 5.5 22 17" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <path d="M11 11c2.5-3 6-3.5 8-2-1 2.5-3.5 4-7 3.5" />
                      <path d="M11 12.5c2-1 4.5-1 6.5-.5" />
                      <path d="M3 16.5c1.5-1 3.5-1 5.5 0l3.5 1c1.2.3 2.3-.5 2.3-1.5 0-.8-.6-1.4-1.5-1.6l-3.3-.7" />
                      <path d="M3 20h10.5c1.5 0 3-.6 4.2-1.7L21 15.5c.7-.6.7-1.7 0-2.3-.6-.6-1.6-.6-2.3 0l-2.4 2.1" />
                    </svg>
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-[#262124]">Más comodidad</div>
                </div>
                <div className="text-sm sm:text-[15px] text-gray-700 leading-snug">
                  Presionás parejo sin lastimarte la mano
                </div>
              </div>

              {/* Más facilidad: Scissors + dotted cut line */}
              <div className="bg-white p-5 rounded-2xl border border-[#F49BC2]/20 shadow-xs space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
                    <svg viewBox="1.5 2.5 22 19" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <circle cx="6" cy="7" r="2.5" />
                      <circle cx="6" cy="17" r="2.5" />
                      <path d="M8.1 8.5L17 15.5" />
                      <path d="M8.1 15.5L17 8.5" />
                      <path d="M13.5 12h2M17.5 12h2M21 12h1" strokeDasharray="2 2" />
                    </svg>
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-[#262124]">Más facilidad</div>
                </div>
                <div className="text-sm sm:text-[15px] text-gray-700 leading-snug">
                  Cortás y desmoldás sin esfuerzo
                </div>
              </div>

              {/* Más precisión: Bullseye target crosshair */}
              <div className="bg-white p-5 rounded-2xl border border-[#F49BC2]/20 shadow-xs space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
                    <svg viewBox="1 1 22 22" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <circle cx="12" cy="12" r="7.5" />
                      <circle cx="12" cy="12" r="3.5" />
                      <circle cx="12" cy="12" r="1.1" fill="currentColor" />
                      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
                    </svg>
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-[#262124]">Más precisión</div>
                </div>
                <div className="text-sm sm:text-[15px] text-gray-700 leading-snug">
                  Mejor control al cortar o marcar
                </div>
              </div>

              {/* Más practicidad: Interlocking double gears */}
              <div className="bg-white p-5 rounded-2xl border border-[#F49BC2]/20 shadow-xs space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
                    <svg viewBox="2 1.5 21 20.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <circle cx="9.5" cy="14.5" r="2.3" />
                      <path d="M9.5 9.2v1.2M9.5 18.6v1.2M4.2 14.5h1.2M13.6 14.5h1.2M5.8 10.8l.9.9M12.3 17.3l.9.9M13.2 10.8l-.9.9M6.7 17.3l-.9.9" />
                      <circle cx="9.5" cy="14.5" r="4.3" />
                      <circle cx="17" cy="7.5" r="1.5" />
                      <circle cx="17" cy="7.5" r="3" />
                      <path d="M17 3.5v1M17 10.5v1M13 7.5h1M20 7.5h1M14.2 4.7l.7.7M19.1 9.6l.7.7M19.8 4.7l-.7.7M14.9 9.6l-.7.7" />
                    </svg>
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-[#262124]">Más practicidad</div>
                </div>
                <div className="text-sm sm:text-[15px] text-gray-700 leading-snug">
                  Ideal para grandes producciones
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/catalogo"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#F49BC2] hover:bg-[#e06c9f] text-white text-xs sm:text-sm font-extrabold tracking-[0.14em] uppercase shadow-sm transition"
              >
                <span>Conocé todos los diseños con agarre</span>
                <ArrowRight size={16} strokeWidth={2.4} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof & Real Mercado Libre Reviews Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-1.5">
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Reseñas Reales
          </span>
          <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight">
            Lo que dicen nuestros clientes
          </h2>
          <div className="flex items-center justify-center gap-2 pt-1 text-sm text-gray-600 font-medium">
            <span className="flex items-center text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
              ))}
            </span>
            <span>Más de 5.000 ventas verificadas en Mercado Libre</span>
          </div>
        </div>

        {/* Official Mercado Libre Reputation Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#fbf8f9] border border-gray-100 rounded-2xl p-5 text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-extrabold text-[#262124]">+5 años</div>
            <div className="text-xs sm:text-sm text-gray-600 font-medium">Diseñando y vendiendo cortantes 3D</div>
          </div>
          <div className="bg-[#fbf8f9] border border-gray-100 rounded-2xl p-5 text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-extrabold text-[#262124]">+5.000</div>
            <div className="text-xs sm:text-sm text-gray-600 font-medium">Ventas concretadas en Mercado Libre</div>
          </div>
          <div className="bg-[#FFF9E6] border border-amber-200/70 rounded-2xl p-5 text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-extrabold text-amber-900">
              <ShieldCheck size={20} className="text-amber-600" />
              <span>MercadoLíder Platinum</span>
            </div>
            <div className="text-xs sm:text-sm text-amber-900/80 font-medium">La reputación más alta de Mercado Libre</div>
          </div>
          <div className="bg-[#fbf8f9] border border-gray-100 rounded-2xl p-5 text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700">98%</div>
            <div className="text-xs sm:text-sm text-gray-600 font-medium">De calificaciones positivas reales</div>
          </div>
        </div>

        {/* Verified Buyer Reviews Grid with Real ML Buyer Photos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {meliReviews.map((rev, idx) => (
            <article
              key={idx}
              className="bg-white border border-gray-100 rounded-3xl p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                {rev.image && (
                  <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
                    <img
                      src={rev.image}
                      alt={`Foto de compradora - ${rev.product}`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={15} fill="currentColor" strokeWidth={0} />
                  ))}
                </div>
                <p className="text-sm sm:text-base text-gray-700 leading-relaxed italic">
                  "{rev.comment}"
                </p>
              </div>

              <div className="pt-3 border-t border-gray-100">
                <div className="text-sm font-extrabold text-[#262124]">{rev.product}</div>
                <div className="text-xs text-gray-500 font-medium mt-0.5">
                  {rev.image ? '📸 Foto y opinión de una compradora' : '✓ Opinión verificada en Mercado Libre'}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Direct Link to Official Mercado Libre Store */}
        <div className="text-center pt-2">
          <a
            href="https://www.mercadolibre.com.ar/pagina/moldecito"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-4 border border-gray-900 text-gray-900 hover:bg-black hover:text-white text-xs sm:text-sm font-bold tracking-[0.16em] uppercase rounded-full transition"
          >
            <span>Ver nuestra cuenta oficial de Mercado Libre</span>
            <ExternalLink size={15} />
          </a>
        </div>
      </section>

      {/* Real Frequently Asked Questions (FAQ) Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 space-y-1.5">
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Preguntas Frecuentes
          </span>
          <h2 className="text-[26px] sm:text-3xl font-extrabold text-[#262124] tracking-tight">
            Todo lo que necesitás saber
          </h2>
        </div>

        <div className="space-y-3.5">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-colors ${
                  isOpen ? 'border-[#F49BC2] bg-[#FBE4EE]/30' : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4"
                  aria-expanded={isOpen}
                >
                  <span className="text-base sm:text-lg font-extrabold text-[#262124] leading-snug">
                    {faq.question}
                  </span>
                  <ChevronDown
                    size={20}
                    className={`text-[#e06c9f] flex-shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm sm:text-base text-gray-700 leading-relaxed border-t border-[#F49BC2]/20 pt-3.5">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Minimalist Value Pillars */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 py-10 sm:py-12 border-y border-gray-100 text-left">
          <div className="flex items-center justify-start gap-5">
            <div className="w-14 h-14 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
              <Award size={26} strokeWidth={1.8} />
            </div>
            <div>
              <h4 className="font-extrabold text-[15px] sm:text-base uppercase tracking-wider text-gray-900">Diseño Propio y Agarre Trasero</h4> 
              <p className="text-[15px] sm:text-sm text-gray-600 mt-1 leading-relaxed">Impresos en 3D y revisados uno por uno en Lomas de Zamora</p>
            </div>
          </div>

          <div className="flex items-center justify-start gap-5">
            <div className="w-14 h-14 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
              <Truck size={26} strokeWidth={1.8} />
            </div>
            <div>
              <h4 className="font-extrabold text-[15px] sm:text-base uppercase tracking-wider text-gray-900">Envío Gratis en AMBA desde $60.000</h4>
              <p className="text-[15px] sm:text-sm text-gray-600 mt-1 leading-relaxed">Logística propia en AMBA, Correo Argentino al país y retiro gratis</p>
            </div>
          </div>

          <div className="flex items-center justify-start gap-5">
            <div className="w-14 h-14 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center flex-shrink-0">
              <MessageCircle size={26} strokeWidth={1.8} />
            </div>
            <div>
              <h4 className="font-extrabold text-[15px] sm:text-base uppercase tracking-wider text-gray-900">Atención por WhatsApp (11 3154-9457)</h4>
              <p className="text-[15px] sm:text-sm text-gray-600 mt-1 leading-relaxed">Armá tu combo de modelos sueltos y te asesoramos</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
