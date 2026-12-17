import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Save, Percent } from 'lucide-react';
import type { SiteSettings, ShippingZone, Category } from '../../types';
import {
  fetchAdminSettings,
  updateAdminSettings,
  fetchAdminCategories,
  bulkUpdatePricesByPercentage,
  bulkUpdateStandardPriceScale,
} from '../../lib/adminApi';
import { DEFAULT_SETTINGS } from '../../lib/api';
import {
  formatCurrency,
  getStandardPriceScale,
  applyCommercialRounding,
} from '../../lib/orderUtils';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Bulk Price Updater & Combo Scale state
  const [bulkMode, setBulkMode] = useState<'scale' | 'pct'>('scale');
  const [bulkPct, setBulkPct] = useState<number>(15);
  const [bulkCategory, setBulkCategory] = useState<string>('');
  const [bulkRounding, setBulkRounding] = useState<'99' | '50' | '100' | 'exact'>('99');
  const [scaleForm, setScaleForm] = useState(() => getStandardPriceScale());
  const [applyingPrice, setApplyingPrice] = useState(false);

  useEffect(() => {
    fetchAdminSettings().then(setSettings);
    fetchAdminCategories().then(setCategories);
    setScaleForm(getStandardPriceScale());
  }, []);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const updateZone = (idx: number, patch: Partial<ShippingZone>) => {
    const nextZones = settings.shippingZones.map((z, i) =>
      i === idx ? { ...z, ...patch } : z
    );
    setSettings({ ...settings, shippingZones: nextZones });
  };

  const addZone = () => {
    setSettings({
      ...settings,
      shippingZones: [
        ...settings.shippingZones,
        { name: 'Nueva Zona de Envío', cost: 5000, freeFrom: 60000 },
      ],
    });
  };

  const removeZone = (idx: number) => {
    setSettings({
      ...settings,
      shippingZones: settings.shippingZones.filter((_, i) => i !== idx),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const [updated] = await Promise.all([
        updateAdminSettings(settings),
        bulkUpdateStandardPriceScale({
          tier1: Number(scaleForm.tier1) || 2899,
          tier20: Number(scaleForm.tier20) || 2199,
          tier50: Number(scaleForm.tier50) || 1999,
          tier80: Number(scaleForm.tier80) || 1699,
        }),
      ]);
      setSettings(updated);
      showNotice('Configuración y escala de precios guardadas correctamente');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyBulkPrice = async () => {
    setApplyingPrice(true);
    try {
      if (bulkMode === 'pct') {
        const { newScale } = await bulkUpdatePricesByPercentage({
          percentage: Number(bulkPct) || 0,
          categoryId: bulkCategory || undefined,
          roundingMode: bulkRounding,
          updateComboScale: !bulkCategory,
        });
        setScaleForm(newScale);
        showNotice(
          `Precios actualizados (${bulkPct > 0 ? `+${bulkPct}%` : `${bulkPct}%`}) en el catálogo`
        );
      } else {
        const { newScale } = await bulkUpdateStandardPriceScale({
          tier1: Number(scaleForm.tier1) || 2899,
          tier20: Number(scaleForm.tier20) || 2199,
          tier50: Number(scaleForm.tier50) || 1999,
          tier80: Number(scaleForm.tier80) || 1699,
        });
        setScaleForm(newScale);
        showNotice(
          `Nueva escala aplicada: ${formatCurrency(newScale.tier1)} / ${formatCurrency(newScale.tier20)} / ${formatCurrency(newScale.tier50)} / ${formatCurrency(newScale.tier80)}`
        );
      }
    } finally {
      setApplyingPrice(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Ajustes Globales del Negocio
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Precios Mayoristas, Envíos y Contacto
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
              <CheckCircle2 size={16} />
              <span>{feedback}</span>
            </div>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#151515] hover:bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition shadow-xs"
          >
            <Save size={16} />
            <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
          </button>
        </div>
      </div>

      {/* Global Price Scale & Bulk Price Updater Card */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-200/80 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#262124] flex items-center gap-2">
              <Percent size={19} className="text-[#d84e85]" />
              <span>Escala de Precios por Cantidad y Actualizador Masivo</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Actualizá los precios del catálogo y los tramos de combo (1 a 19, 20+, 50+ y 80+) desde un solo lugar.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="inline-flex p-1 rounded-2xl bg-gray-100 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setBulkMode('scale')}
              className={`py-2 px-3.5 rounded-xl text-xs font-extrabold transition ${
                bulkMode === 'scale'
                  ? 'bg-white text-[#262124] shadow-2xs'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              Escala Manual ($)
            </button>
            <button
              type="button"
              onClick={() => setBulkMode('pct')}
              className={`py-2 px-3.5 rounded-xl text-xs font-extrabold transition ${
                bulkMode === 'pct'
                  ? 'bg-white text-[#262124] shadow-2xs'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              Por Porcentaje (+ / - %)
            </button>
          </div>
        </div>

        {bulkMode === 'scale' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/70">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1.5">
                  De 1 a 19 moldes (Individual)
                </label>
                <input
                  type="number"
                  min="1"
                  value={scaleForm.tier1}
                  onChange={(e) =>
                    setScaleForm({ ...scaleForm, tier1: Number(e.target.value) })
                  }
                  className="w-full p-2.5 text-base font-extrabold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#fbf8f9] border border-[#F49BC2]/40">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1.5">
                  Llevando 20 o más (c/u)
                </label>
                <input
                  type="number"
                  min="1"
                  value={scaleForm.tier20}
                  onChange={(e) =>
                    setScaleForm({ ...scaleForm, tier20: Number(e.target.value) })
                  }
                  className="w-full p-2.5 text-base font-extrabold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#fbf8f9] border border-[#F49BC2]/40">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1.5">
                  Llevando 50 o más (c/u)
                </label>
                <input
                  type="number"
                  min="1"
                  value={scaleForm.tier50}
                  onChange={(e) =>
                    setScaleForm({ ...scaleForm, tier50: Number(e.target.value) })
                  }
                  className="w-full p-2.5 text-base font-extrabold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#FBE4EE]/55 border border-[#F49BC2]">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1.5">
                  Llevando 80 o más (Mayorista)
                </label>
                <input
                  type="number"
                  min="1"
                  value={scaleForm.tier80}
                  onChange={(e) =>
                    setScaleForm({ ...scaleForm, tier80: Number(e.target.value) })
                  }
                  className="w-full p-2.5 text-base font-extrabold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1.5">
                  ¿A qué productos aplicar?
                </label>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="w-full p-3 text-sm font-semibold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                >
                  <option value="">Todos los productos + Escala de Combos</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      Solo categoría: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1.5">
                  Porcentaje de ajuste (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={bulkPct}
                  onChange={(e) => setBulkPct(Number(e.target.value))}
                  className="w-full p-3 text-base font-extrabold rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1.5">
                  Redondeo comercial
                </label>
                <select
                  value={bulkRounding}
                  onChange={(e) =>
                    setBulkRounding(e.target.value as '99' | '50' | '100' | 'exact')
                  }
                  className="w-full p-3 text-sm font-semibold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                >
                  <option value="99">Terminado en 99 (ej: $3.299)</option>
                  <option value="50">Múltiplo de $50 (ej: $3.300)</option>
                  <option value="100">Múltiplo de $100 (ej: $3.300)</option>
                  <option value="exact">Exacto sin redondear</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-gray-500">Atajos:</span>
                {[5, 10, 15, 20, 25, -10].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBulkPct(val)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold transition ${
                      bulkPct === val
                        ? 'bg-[#d84e85] text-white'
                        : 'bg-[#FBE4EE] text-[#d84e85] hover:bg-[#F49BC2]/40'
                    }`}
                  >
                    {val > 0 ? `+${val}%` : `${val}%`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={applyingPrice}
                onClick={handleApplyBulkPrice}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white border border-[#F49BC2]/50 text-xs sm:text-sm font-extrabold uppercase tracking-wider transition"
              >
                <Percent size={15} />
                <span>
                  {applyingPrice
                    ? 'Aplicando...'
                    : `Aplicar ${bulkPct > 0 ? `+${bulkPct}%` : `${bulkPct}%`} ahora`}
                </span>
              </button>
            </div>

            {/* Live Preview Box */}
            {(() => {
              const current = getStandardPriceScale();
              const factor = 1 + (Number(bulkPct) || 0) / 100;
              const p1 = applyCommercialRounding(current.tier1 * factor, bulkRounding);
              const p20 = applyCommercialRounding(current.tier20 * factor, bulkRounding);
              const p50 = applyCommercialRounding(current.tier50 * factor, bulkRounding);
              const p80 = applyCommercialRounding(current.tier80 * factor, bulkRounding);

              return (
                <div className="p-4 rounded-2xl bg-[#FBE4EE]/55 border border-[#F49BC2]/40 space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
                    Vista previa en vivo (Precio actual → Precio nuevo)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/30">
                      <div className="text-gray-500 font-bold">1 a 19 moldes</div>
                      <div className="text-gray-400 line-through">
                        {formatCurrency(current.tier1)}
                      </div>
                      <div className="text-base font-extrabold text-[#262124]">
                        {formatCurrency(p1)}
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/30">
                      <div className="text-gray-500 font-bold">20 a 49 u.</div>
                      <div className="text-gray-400 line-through">
                        {formatCurrency(current.tier20)}
                      </div>
                      <div className="text-base font-extrabold text-[#262124]">
                        {formatCurrency(p20)}
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/30">
                      <div className="text-gray-500 font-bold">50 a 79 u.</div>
                      <div className="text-gray-400 line-through">
                        {formatCurrency(current.tier50)}
                      </div>
                      <div className="text-base font-extrabold text-[#262124]">
                        {formatCurrency(p50)}
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/30">
                      <div className="text-gray-500 font-bold">80+ u.</div>
                      <div className="text-gray-400 line-through">
                        {formatCurrency(current.tier80)}
                      </div>
                      <div className="text-base font-extrabold text-[#d84e85]">
                        {formatCurrency(p80)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Shipping Zones */}
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-200/80 shadow-2xs space-y-5">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#262124]">
                Zonas y Costos de Envío
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Estos valores aparecen en el Carrito y en el Checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={addZone}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FBE4EE] text-[#d84e85] text-xs font-extrabold uppercase tracking-wider"
            >
              <Plus size={15} />
              <span>Sumar Zona</span>
            </button>
          </div>

          <div className="space-y-3">
            {settings.shippingZones.map((zone, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-4 rounded-2xl bg-gray-50 border border-gray-200/70"
              >
                <div className="sm:col-span-6">
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Nombre de la Zona / Localidades
                  </label>
                  <input
                    type="text"
                    value={zone.name}
                    onChange={(e) => updateZone(idx, { name: e.target.value })}
                    className="w-full p-2.5 text-sm rounded-xl border border-gray-300 bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Costo (ARS)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={zone.cost}
                    onChange={(e) => updateZone(idx, { cost: Number(e.target.value) })}
                    className="w-full p-2.5 text-sm rounded-xl border border-gray-300 bg-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Envío Gratis desde (ARS)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={zone.freeFrom}
                    onChange={(e) =>
                      updateZone(idx, { freeFrom: Number(e.target.value) })
                    }
                    className="w-full p-2.5 text-sm rounded-xl border border-gray-300 bg-white"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeZone(idx)}
                    className="p-2.5 text-gray-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition"
                    title="Eliminar zona"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* WhatsApp & Business Info */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-200/80 shadow-2xs space-y-5">
          <h2 className="text-lg font-extrabold text-[#262124] border-b border-gray-100 pb-3">
            WhatsApp Receptor de Pedidos y Datos de Taller
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-1">
                Número de WhatsApp (formato internacional sin +)
              </label>
              <input
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappNumber: e.target.value })
                }
                placeholder="5491131549457"
                className="w-full p-3 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-1">
                Email de Contacto
              </label>
              <input
                type="email"
                value={settings.businessInfo.email}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    businessInfo: { ...settings.businessInfo, email: e.target.value },
                  })
                }
                className="w-full p-3 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-gray-800 mb-1">
                Dirección / Ubicación del Taller
              </label>
              <input
                type="text"
                value={settings.businessInfo.address}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    businessInfo: { ...settings.businessInfo, address: e.target.value },
                  })
                }
                className="w-full p-3 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
