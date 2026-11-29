import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Star,
  Eye,
  EyeOff,
  X,
  CheckCircle2,
} from 'lucide-react';
import type { Product, Category } from '../../types';
import {
  fetchAdminProducts,
  fetchAdminCategories,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
} from '../../lib/adminApi';
import { getProductImageUrl } from '../../lib/api';
import { formatCurrency } from '../../lib/orderUtils';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    basePrice: 2899,
    stock: 150,
    category: 'cat-1',
    imageUrl: '',
    tagsInput: '',
    active: true,
    featured: false,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([fetchAdminProducts(), fetchAdminCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  // Lock background page scroll while product create/edit modal is open
  useEffect(() => {
    if (modalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalOpen]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      name: '',
      slug: '',
      description: '',
      basePrice: 2899,
      stock: 150,
      category: categories[0]?._id || 'cat-1',
      imageUrl: '',
      tagsInput: '',
      active: true,
      featured: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    const catId =
      typeof product.category === 'object' ? product.category._id : product.category;
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      basePrice: product.basePrice,
      stock: product.stock ?? 150,
      category: catId,
      imageUrl: product.images?.[0] || '',
      tagsInput: (product.tags || []).join(', '),
      active: product.active,
      featured: product.featured,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSlug = form.slug.trim() || slugify(form.name);
    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const images = form.imageUrl.trim()
      ? [form.imageUrl.trim()]
      : editingProduct?.images?.length
      ? editingProduct.images
      : ['/assets/logo-moldecito.webp'];

    if (editingProduct) {
      const updated = await updateAdminProduct(editingProduct._id, {
        name: form.name.trim(),
        slug: finalSlug,
        description: form.description.trim(),
        basePrice: Number(form.basePrice) || 2899,
        stock: Number(form.stock) || 0,
        category: form.category,
        images,
        tags,
        active: form.active,
        featured: form.featured,
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === editingProduct._id ? updated : p))
      );
      showNotice(`Producto "${updated.name}" actualizado`);
    } else {
      const created = await createAdminProduct({
        name: form.name.trim(),
        slug: finalSlug,
        description: form.description.trim(),
        basePrice: Number(form.basePrice) || 2899,
        stock: Number(form.stock) || 150,
        category: form.category,
        images,
        tags,
        active: form.active,
        featured: form.featured,
      });
      setProducts((prev) => [created, ...prev]);
      showNotice(`Producto "${created.name}" creado`);
    }
    setModalOpen(false);
  };

  const toggleActive = async (product: Product) => {
    const updated = await updateAdminProduct(product._id, {
      active: !product.active,
    });
    setProducts((prev) => prev.map((p) => (p._id === product._id ? updated : p)));
    showNotice(
      updated.active
        ? `"${updated.name}" visible en la tienda`
        : `"${updated.name}" pausado en la tienda`
    );
  };

  const toggleFeatured = async (product: Product) => {
    const updated = await updateAdminProduct(product._id, {
      featured: !product.featured,
    });
    setProducts((prev) => prev.map((p) => (p._id === product._id ? updated : p)));
    showNotice(
      updated.featured
        ? `"${updated.name}" destacado en la Home`
        : `"${updated.name}" quitado de Más Vendidos`
    );
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`¿Eliminar el producto "${product.name}"?`)) return;
    await deleteAdminProduct(product._id);
    setProducts((prev) => prev.filter((p) => p._id !== product._id));
    showNotice(`Producto "${product.name}" eliminado`);
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const catId = typeof p.category === 'object' ? p.category._id : p.category;
    const catSlug = typeof p.category === 'object' ? p.category.slug : p.category;
    const matchesCat =
      !categoryFilter || catId === categoryFilter || catSlug === categoryFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Catálogo
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Productos ({filteredProducts.length})
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
              <CheckCircle2 size={16} />
              <span>{feedback}</span>
            </div>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#151515] hover:bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition shadow-xs"
          >
            <Plus size={16} />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('')}
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
              !categoryFilter
                ? 'bg-[#151515] text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Todas
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setCategoryFilter(c._id)}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition ${
                categoryFilter === c._id
                  ? 'bg-[#151515] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Buscar molde o etiqueta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2.5 text-sm rounded-full border border-gray-300 bg-gray-50 focus:bg-white focus:outline-none focus:border-black"
          />
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-black"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">Cargando productos...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-xs font-extrabold uppercase tracking-wider text-gray-500 bg-gray-50/60">
                  <th className="py-3.5 px-5">Producto</th>
                  <th className="py-3.5 px-5">Categoría</th>
                  <th className="py-3.5 px-5">Precio Base</th>
                  <th className="py-3.5 px-5 text-center">En Home</th>
                  <th className="py-3.5 px-5 text-center">Estado</th>
                  <th className="py-3.5 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredProducts.map((product) => {
                  const catName =
                    typeof product.category === 'object'
                      ? product.category.name
                      : categories.find((c) => c._id === product.category)?.name || 'Cortantes';

                  return (
                    <tr key={product._id} className="hover:bg-gray-50/50 transition">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={getProductImageUrl(product.images?.[0])}
                            alt={product.name}
                            className="w-12 h-12 rounded-xl object-cover bg-gray-50 border border-gray-200 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-gray-900 line-clamp-1">
                              {product.name}
                            </div>
                            <div className="text-xs text-gray-500 truncate max-w-xs">
                              {(product.tags || []).slice(0, 4).join(' • ')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs font-bold text-gray-600 uppercase">
                        {catName}
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-gray-900">
                        {formatCurrency(product.basePrice)}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleFeatured(product)}
                          className={`p-2 rounded-xl transition ${
                            product.featured
                              ? 'bg-[#FBE4EE] text-[#d84e85]'
                              : 'text-gray-300 hover:text-gray-600'
                          }`}
                          title="Destacar en Más Vendidos (Home)"
                        >
                          <Star
                            size={18}
                            className={product.featured ? 'fill-[#d84e85]' : ''}
                          />
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleActive(product)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition ${
                            product.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {product.active ? <Eye size={13} /> : <EyeOff size={13} />}
                          <span>{product.active ? 'Visible' : 'Pausado'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black transition"
                            title="Editar"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-600 transition"
                            title="Eliminar"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-xl font-extrabold text-[#262124]">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-gray-400 hover:text-black"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                      slug: editingProduct ? form.slug : slugify(e.target.value),
                    })
                  }
                  placeholder="Ej: Kit Cortantes + Sellos Capibara x4"
                  className="w-full p-3 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">
                    Precio Unitario Base (ARS) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
                    className="w-full p-3 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">
                    Categoría *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full p-3 text-base rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  URL de Imagen Principal
                </label>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... o /assets/..."
                  className="w-full p-3 text-sm rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Descripción *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Diseño propio impreso en 3D con agarre trasero..."
                  className="w-full p-3 text-sm rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Etiquetas para el buscador (separadas por coma)
                </label>
                <input
                  type="text"
                  value={form.tagsInput}
                  onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
                  placeholder="cumple, animales, capibara, cortantes"
                  className="w-full p-3 text-sm rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="w-4 h-4 accent-[#d84e85]"
                  />
                  <span>Visible en tienda</span>
                </label>

                <label className="flex items-center gap-2 text-sm font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#d84e85]"
                  />
                  <span>Destacar en Home (Más Vendidos)</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-gray-300 text-xs font-bold uppercase tracking-wider text-gray-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#151515] hover:bg-black text-white text-xs font-bold uppercase tracking-wider"
                >
                  Guardar Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
