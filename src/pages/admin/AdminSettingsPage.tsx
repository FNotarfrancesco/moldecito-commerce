import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Save } from 'lucide-react';
import type { SiteSettings, ShippingZone } from '../../types';
import { fetchAdminSettings, updateAdminSettings } from '../../lib/adminApi';
import { DEFAULT_SETTINGS } from '../../lib/api';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminSettings().then(setSettings);
  }, []);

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
      const updated = await updateAdminSettings(settings);
      setSettings(updated);
      setFeedback('Configuración guardada correctamente');
      setTimeout(() => setFeedback(null), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Ajustes del Negocio
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Envíos, WhatsApp y Contacto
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
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#151515] hover:bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition"
          >
            <Save size={16} />
            <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
          </button>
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

      {/* Shipping Zones */}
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
    </form>
  );
}
