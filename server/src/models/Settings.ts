import { Schema, model, models } from 'mongoose';
import type { ISettings } from './interfaces.js';

const settingsSchema = new Schema<ISettings>(
  {
    singleton: { type: String, enum: ['settings'], required: true, unique: true, default: 'settings' },
    whatsappNumber: { type: String, required: true, trim: true, default: '5491131549457' },
    shippingZones: {
      type: [
        {
          name: { type: String, required: true, trim: true },
          cost: { type: Number, required: true, min: 0 },
          freeFrom: { type: Number, required: true, min: 0 },
        },
      ],
      default: [
        { name: 'Retiro en el taller (Lomas de Zamora, a 2 cuadras de la Municipalidad)', cost: 0, freeFrom: 0 },
        { name: 'Zona Sur 1 (Lomas de Zamora, Lanús, Alte. Brown)', cost: 4610, freeFrom: 60000 },
        { name: 'CABA y Zona Sur 2 (CABA, Avellaneda, Quilmes, E. Echeverría)', cost: 7370, freeFrom: 60000 },
        { name: 'Resto de GBA (Zona Oeste, Zona Norte, La Plata, Berazategui, Ezeiza, F. Varela)', cost: 10250, freeFrom: 60000 },
        { name: 'Interior del país (Correo Argentino)', cost: 10250, freeFrom: 100000 },
      ],
    },
    volumeDiscounts: {
      type: [
        {
          minQty: { type: Number, required: true, min: 1 },
          pct: { type: Number, required: true, min: 0, max: 100 },
        },
      ],
      default: [
        { minQty: 20, pct: 24 },
        { minQty: 50, pct: 31 },
        { minQty: 80, pct: 41 },
      ],
    },
    businessInfo: {
      name: { type: String, required: true, trim: true, default: 'Moldecito' },
      address: { type: String, required: true, trim: true, default: 'Lomas de Zamora, Buenos Aires (a 2 cuadras de la Municipalidad)' },
      email: { type: String, required: true, trim: true, lowercase: true, default: 'contacto@moldecito.com.ar' },
      phone: { type: String, required: true, trim: true, default: '+54 9 11 3154-9457' },
    },
  },
  { timestamps: true }
);

export const Settings = models.Settings ?? model<ISettings>('Settings', settingsSchema);

export async function getSettings(): Promise<ISettings> {
  let settings = await Settings.findOne({ singleton: 'settings' }).lean<ISettings>();
  if (!settings) {
    settings = await Settings.create({ singleton: 'settings' });
  }
  return settings as ISettings;
}