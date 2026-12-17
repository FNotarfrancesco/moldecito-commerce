import { Schema, model, models } from 'mongoose';
import type { ICustomer } from './interfaces.js';

const customerSchema = new Schema<ICustomer>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    zip: { type: String, default: '', trim: true },
    zone: { type: String, default: '', trim: true },
    ordersCount: { type: Number, default: 1, min: 1 },
    totalSpent: { type: Number, default: 0, min: 0 },
    lastOrderAt: { type: Date, default: Date.now },
    lastOrderShortId: { type: String, default: '' },
  },
  { timestamps: true }
);

customerSchema.index({ email: 1 }, { unique: true });
customerSchema.index({ phone: 1 });
customerSchema.index({ totalSpent: -1, lastOrderAt: -1 });

export const Customer = models.Customer ?? model<ICustomer>('Customer', customerSchema);
