import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Search, Menu, X, MessageCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';

const ANNOUNCEMENTS = [
  'Envíos a todo el país',
  'Envío gratis desde $60.000 en CABA, Zona Sur y La Plata',
];

export default function Navbar() {
  const { itemCount, openDrawer, settings } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const timer = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setAnnouncementIdx((prev) => (prev + 1) % ANNOUNCEMENTS.length);
        setIsFading(false);
      }, 350);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  // Lock background page scroll while mobile menu drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalogo?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { name: 'Inicio', path: '/' },
    { name: 'Catálogo', path: '/catalogo' },
    { name: 'Cortantes', path: '/catalogo?category=cortantes' },
    { name: 'Sellos', path: '/catalogo?category=sellos' },
    { name: 'Kits', path: '/catalogo?category=packs' },
    { name: 'Seguir mi Pedido', path: '/pedido' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 transition-all">
        {/* Top announcement bar with smooth rotation */}
        <div className="bg-[#F49BC2] text-white text-xs sm:text-xs font-extrabold tracking-[0.12em] sm:tracking-[0.16em] uppercase text-center overflow-hidden min-h-9 py-1.5 px-3 flex items-center justify-center">
        <span
          className={`inline-block drop-shadow-[0_1px_2px_rgba(0,0,0,0.18)] transition-all duration-300 transform ${
            isFading ? 'opacity-0 -translate-y-1' : 'opacity-100 translate-y-0'
          }`}
        >
          {ANNOUNCEMENTS[announcementIdx]}
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Mobile hamburger */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-800 hover:text-black transition"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {/* Brand Logo - Centered on mobile, Left on desktop like Pura Vida */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <img
                src="/assets/logo-moldecito.webp"
                alt="Moldecito"
                className="h-9 sm:h-10 w-auto object-contain"
              />
              <img
                src="/assets/logo-text-moldecito.png"
                alt="moldecito"
                className="h-6 sm:h-7 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 xl:gap-8">
            {navLinks.map((link) => {
              const isActive =
                link.path === '/'
                  ? location.pathname === '/'
                  : link.path === '/pedido'
                  ? location.pathname.startsWith('/pedido')
                  : location.pathname + location.search === link.path;

              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`text-[13px] font-bold tracking-[0.07em] uppercase transition relative py-1 whitespace-nowrap ${
                    isActive
                      ? 'text-rosa-600 after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-rosa-600'
                      : 'text-gray-700 hover:text-black'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Icons */}
          <div className="flex items-center gap-1 sm:gap-3">
            {/* Search Toggle */}
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2.5 text-gray-700 hover:text-black transition"
              aria-label="Buscar"
            >
              <Search size={20} strokeWidth={1.8} />
            </button>

            {/* WhatsApp Direct */}
            <a
              href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent('Hola Moldecito! Quería hacer una consulta.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 hover:border-emerald-500 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50/40 text-[13px] font-semibold tracking-wide transition group"
              title="Contacto por WhatsApp"
            >
              <MessageCircle size={17} strokeWidth={1.8} className="flex-shrink-0 transition group-hover:text-emerald-600" />
              <span className="leading-none pt-[1px]">Escribinos</span>
            </a>

            {/* Cart Icon with high-visibility counter badge */}
            <button
              type="button"
              onClick={openDrawer}
              className="relative p-2.5 text-gray-800 hover:text-black transition"
              aria-label="Carrito"
            >
              <ShoppingBag size={23} strokeWidth={1.9} />
              {itemCount > 0 && (
                <span className="absolute top-0.5 -right-0.5 bg-[#d84e85] text-white text-[11px] font-extrabold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center shadow-xs">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Minimalist Search Overlay */}
        {searchOpen && (
          <div className="py-4 border-t border-gray-100 animate-fadeIn">
            <form onSubmit={handleSearchSubmit} className="relative max-w-xl mx-auto">
              <input
                type="text"
                autoFocus
                placeholder="Buscar cortante, flor, número, sello..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 text-sm rounded-full border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:border-black transition"
              />
              <Search size={18} className="absolute left-3.5 top-3 text-gray-400" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-700"
                >
                  <X size={16} />
                </button>
              )}
            </form>
          </div>
        )}
      </div>
      </header>

      {/* Mobile Menu Drawer (rendered outside <header> so backdrop-blur does not clip fixed positioning) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          {/* Backdrop extended 160px past top & bottom without overflow-hidden clipping */}
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-4/5 max-w-xs bg-white shadow-[0_160px_0_0_#ffffff,0_25px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col justify-between z-10 after:content-[''] after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-white">
            <div className="flex-1 overflow-y-auto overscroll-contain p-6 pb-2">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <img src="/assets/logo-moldecito.webp" alt="Moldecito" className="h-8 w-auto" />
                  <img src="/assets/logo-text-moldecito.png" alt="moldecito" className="h-5 w-auto" />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-gray-500 hover:text-black"
                  aria-label="Cerrar menú"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="mt-6 flex flex-col divide-y divide-gray-100">
                {navLinks.map((link) => (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-4 text-base font-bold tracking-wider uppercase text-gray-800 hover:text-rosa-600 transition"
                  >
                    {link.name}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="p-6 pt-4 border-t border-gray-100 bg-white">
              <a
                href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent('Hola Moldecito!')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-4 bg-[#151515] text-white text-sm font-bold uppercase tracking-wider rounded-full hover:bg-black transition shadow-sm"
              >
                <MessageCircle size={18} />
                <span>WhatsApp Directo</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
