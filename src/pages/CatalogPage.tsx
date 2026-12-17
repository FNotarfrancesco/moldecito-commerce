import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X, ArrowUpDown } from 'lucide-react';
import type { Product, Category } from '../types';
import { fetchProducts, fetchCategories } from '../lib/api';
import ProductCard from '../components/ProductCard';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentCategory = searchParams.get('category') || '';
  const currentSearch = searchParams.get('search') || '';
  const currentSort = searchParams.get('sort') || '-createdAt';
  const currentPage = parseInt(searchParams.get('page') || '1');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(currentSearch);

  useEffect(() => {
    fetchCategories().then(setCategories);
  }, []);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    setLoading(true);
    fetchProducts({
      category: currentCategory || undefined,
      search: currentSearch || undefined,
      sort: currentSort,
      page: currentPage,
      limit: 16,
    })
      .then((res) => {
        setProducts(res.data);
        setPagination(res.pagination);
      })
      .finally(() => setLoading(false));
  }, [currentCategory, currentSearch, currentSort, currentPage]);

  const updateParam = (key: string, val: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (!val) {
      params.delete(key);
    } else {
      params.set(key, val);
    }
    if (key !== 'page') {
      params.delete('page');
    }
    setSearchParams(params);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('search', searchInput.trim() || null);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Catalog Header */}
      <div className="text-center space-y-2 pb-2">
        <span className="text-xs sm:text-sm font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
          Colección Completa
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
          {currentCategory
            ? categories.find((c) => c.slug === currentCategory)?.name || 'Catálogo'
            : 'Catálogo de Modelos'}
        </h1>
        <p className="text-sm sm:text-base text-gray-600 max-w-lg mx-auto">
          Diseño propio e impresión 3D de alta definición con agarre trasero. Combiná cualquier modelo para activar los descuentos por cantidad.
        </p>
      </div>

      {/* Clean Category Navigation & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        {/* Category Tabs — flex-wrap ensures no category is ever clipped */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateParam('category', null)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-full whitespace-nowrap transition ${
              !currentCategory
                ? 'bg-[#151515] text-white shadow-2xs'
                : 'text-gray-700 bg-gray-100/80 hover:text-black hover:bg-gray-200/70'
            }`}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-full whitespace-nowrap transition ${
                currentCategory === cat.slug
                  ? 'bg-[#151515] text-white shadow-2xs'
                  : 'text-gray-700 bg-gray-100/80 hover:text-black hover:bg-gray-200/70'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search & Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-56">
            <input
              type="text"
              placeholder="Buscar modelo..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-full border border-gray-300 bg-gray-50/60 focus:bg-white focus:outline-none focus:border-black transition"
            />
            <Search size={15} className="absolute left-3 top-2.5 text-gray-500" />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateParam('search', null);
                }}
                className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-800"
              >
                <X size={15} />
              </button>
            )}
          </form>

          <div className="flex items-center justify-between sm:justify-start gap-2 border border-gray-300 rounded-full px-3.5 py-2 text-sm text-gray-800 bg-white flex-shrink-0">
            <ArrowUpDown size={14} className="text-gray-500 flex-shrink-0" />
            <select
              value={currentSort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="bg-transparent focus:outline-none text-xs sm:text-sm font-bold cursor-pointer w-full"
            >
              <option value="-createdAt">Más nuevos</option>
              <option value="basePrice">Menor precio</option>
              <option value="-basePrice">Mayor precio</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="aspect-square bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <p className="text-base font-semibold text-gray-800">
            No se encontraron productos con esos filtros.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="px-5 py-2.5 border border-gray-900 text-gray-900 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition"
          >
            Ver todos los modelos
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-8">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => updateParam('page', String(currentPage - 1))}
                className="px-4 py-2 rounded-full border border-gray-200 text-xs font-bold uppercase tracking-wider disabled:opacity-30 hover:bg-gray-50 transition"
              >
                Anterior
              </button>
              <span className="text-xs text-gray-500 px-3">
                {pagination.page} / {pagination.pages}
              </span>
              <button
                type="button"
                disabled={currentPage >= pagination.pages}
                onClick={() => updateParam('page', String(currentPage + 1))}
                className="px-4 py-2 rounded-full border border-gray-200 text-xs font-bold uppercase tracking-wider disabled:opacity-30 hover:bg-gray-50 transition"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
