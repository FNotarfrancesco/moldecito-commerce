import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import type { Category } from '../../types';
import {
  fetchAdminCategories,
  saveAdminCategory,
  deleteAdminCategory,
} from '../../lib/adminApi';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminCategories().then(setCategories);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const slug =
      newSlug.trim() ||
      newName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-');
    const created = await saveAdminCategory({
      name: newName.trim(),
      slug,
      order: categories.length + 1,
      active: true,
    });
    setCategories((prev) => [...prev, created]);
    setNewName('');
    setNewSlug('');
    setFeedback(`Categoría "${created.name}" agregada`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const toggleActive = async (cat: Category) => {
    const updated = await saveAdminCategory({
      ...cat,
      active: !cat.active,
    });
    setCategories((prev) => prev.map((c) => (c._id === cat._id ? updated : c)));
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`¿Eliminar categoría "${cat.name}"?`)) return;
    await deleteAdminCategory(cat._id);
    setCategories((prev) => prev.filter((c) => c._id !== cat._id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Organización
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Categorías ({categories.length})
          </h1>
        </div>
        {feedback && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
            <CheckCircle2 size={16} />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Add Category Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white p-5 sm:p-6 rounded-3xl border border-gray-200/80 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
      >
        <div className="flex-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
            Nombre de Categoría
          </label>
          <input
            type="text"
            required
            placeholder="Ej: Cortantes Navideños"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full p-3 text-sm rounded-xl border border-gray-300 focus:outline-none focus:border-black"
          />
        </div>
        <div className="sm:w-56">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
            Slug (URL opcional)
          </label>
          <input
            type="text"
            placeholder="navidad"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            className="w-full p-3 text-sm rounded-xl border border-gray-300 focus:outline-none focus:border-black"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#151515] hover:bg-black text-white text-xs font-bold uppercase tracking-wider transition"
        >
          <Plus size={16} />
          <span>Agregar</span>
        </button>
      </form>

      {/* Categories List */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs divide-y divide-gray-100">
        {categories.map((cat) => (
          <div
            key={cat._id}
            className="p-5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="font-extrabold text-base text-[#262124]">
                {cat.name}
              </div>
              <div className="text-xs text-gray-500">
                Filtro URL: <code>/catalogo?category={cat.slug}</code>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toggleActive(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                  cat.active
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {cat.active ? 'Activa' : 'Oculta'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat)}
                className="p-2 text-gray-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition"
                title="Eliminar categoría"
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
