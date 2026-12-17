import type {
  AdminUser,
  Order,
  OrderStatus,
  Product,
  Category,
  SiteSettings,
  CustomerRecord,
} from '../types';
import {
  getLocalOrders,
  saveLocalOrders,
  getLocalProducts,
  saveLocalProducts,
  getLocalCategories,
  saveLocalCategories,
  getLocalSettings,
  saveLocalSettings,
} from './api';
import {
  getStandardPriceScale,
  saveStandardPriceScale,
  applyCommercialRounding,
  type StandardPriceScale,
} from './orderUtils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const LOCAL_AUTH_KEY = 'moldecito_admin_session';

// ---- AUTH ----
export async function adminLogin(email: string, password: string): Promise<AdminUser> {
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Credenciales inválidas');
    }
    const json = await res.json();
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(json.user));
    return json.user;
  } catch (err: any) {
    // Fallback local demo login when backend / MongoDB is not running
    if (
      (email.toLowerCase() === 'admin@moldecito.com.ar' || email.toLowerCase() === 'admin@moldecito.com') &&
      (password === 'moldecito2026' || password === 'admin123')
    ) {
      const demoUser: AdminUser = {
        id: 'admin-owner-1',
        email: 'admin@moldecito.com.ar',
        name: 'Administrador Moldecito',
        role: 'owner',
      };
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(demoUser));
      return demoUser;
    }
    throw new Error(err.message || 'Email o contraseña incorrectos');
  }
}

export async function adminLogout(): Promise<void> {
  localStorage.removeItem(LOCAL_AUTH_KEY);
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {}
}

export async function fetchCurrentAdmin(): Promise<AdminUser | null> {
  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      return json.user;
    }
  } catch {}
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ---- ORDERS ----
export async function fetchAdminOrders(params?: {
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<Order[]> {
  try {
    const url = new URL(`${API_URL}/admin/orders`);
    if (params?.status) url.searchParams.set('status', params.status);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.dateFrom) url.searchParams.set('dateFrom', params.dateFrom);
    if (params?.dateTo) url.searchParams.set('dateTo', params.dateTo);
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    let orders = [...getLocalOrders()];
    if (params?.status) {
      orders = orders.filter((o) => o.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      orders = orders.filter(
        (o) =>
          o.shortId.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q) ||
          o.customer.phone.toLowerCase().includes(q) ||
          o.customer.email.toLowerCase().includes(q)
      );
    }
    if (params?.dateFrom) {
      const fromTime = new Date(`${params.dateFrom}T00:00:00`).getTime();
      if (!isNaN(fromTime)) {
        orders = orders.filter((o) => new Date(o.createdAt).getTime() >= fromTime);
      }
    }
    if (params?.dateTo) {
      const toTime = new Date(`${params.dateTo}T23:59:59.999`).getTime();
      if (!isNaN(toTime)) {
        orders = orders.filter((o) => new Date(o.createdAt).getTime() <= toTime);
      }
    }
    return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<Order> {
  try {
    const res = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    const orders = getLocalOrders();
    const nowIso = new Date().toISOString();
    let updatedOrder: Order | null = null;

    const nextOrders = orders.map((o) => {
      if (o._id === orderId || o.shortId === orderId) {
        updatedOrder = {
          ...o,
          status,
          updatedAt: nowIso,
          ...(status === 'paid' ? { paidAt: nowIso } : {}),
          ...(status === 'shipped' ? { shippedAt: nowIso } : {}),
          ...(status === 'delivered' ? { deliveredAt: nowIso } : {}),
          statusHistory: [
            ...(o.statusHistory || []),
            { status, at: nowIso, by: 'admin' },
          ],
        };
        return updatedOrder;
      }
      return o;
    });

    saveLocalOrders(nextOrders);
    if (!updatedOrder) throw new Error('Pedido no encontrado');
    return updatedOrder;
  }
}

// ---- PRODUCTS ----
export async function fetchAdminProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${API_URL}/admin/products?limit=100`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    return getLocalProducts();
  }
}

export async function createAdminProduct(
  payload: Omit<Product, '_id' | 'createdAt' | 'updatedAt'>
): Promise<Product> {
  try {
    const res = await fetch(`${API_URL}/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    const products = getLocalProducts();
    const categories = getLocalCategories();
    const catId = typeof payload.category === 'object' ? payload.category._id : payload.category;
    const catObj = categories.find((c) => c._id === catId || c.slug === catId) || {
      _id: 'cat-1',
      name: 'Cortantes con Agarre',
      slug: 'cortantes',
    };
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...payload,
      _id: `mol-${Date.now()}`,
      category: { _id: catObj._id, name: catObj.name, slug: catObj.slug },
      createdAt: now,
      updatedAt: now,
    };
    saveLocalProducts([newProduct, ...products]);
    return newProduct;
  }
}

export async function updateAdminProduct(
  id: string,
  payload: Partial<Product>
): Promise<Product> {
  try {
    const res = await fetch(`${API_URL}/admin/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    const products = getLocalProducts();
    const categories = getLocalCategories();
    let updated: Product | null = null;
    const next = products.map((p) => {
      if (p._id === id) {
        let resolvedCategory = p.category;
        if (payload.category) {
          const catId = typeof payload.category === 'object' ? payload.category._id : payload.category;
          const found = categories.find((c) => c._id === catId || c.slug === catId);
          if (found) resolvedCategory = { _id: found._id, name: found.name, slug: found.slug };
        }
        updated = {
          ...p,
          ...payload,
          category: resolvedCategory,
          updatedAt: new Date().toISOString(),
        };
        return updated;
      }
      return p;
    });
    saveLocalProducts(next);
    if (!updated) throw new Error('Producto no encontrado');
    return updated;
  }
}

export async function deleteAdminProduct(id: string): Promise<void> {
  try {
    const res = await fetch(`${API_URL}/admin/products/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch {
    const products = getLocalProducts();
    saveLocalProducts(products.filter((p) => p._id !== id));
  }
}

export async function bulkUpdatePricesByPercentage(params: {
  percentage: number;
  categoryId?: string;
  roundingMode: '99' | '50' | '100' | 'exact';
  updateComboScale: boolean;
}): Promise<{ updatedProducts: Product[]; newScale: StandardPriceScale }> {
  const factor = 1 + params.percentage / 100;
  const currentScale = getStandardPriceScale();
  let newScale = currentScale;

  if (params.updateComboScale && !params.categoryId) {
    newScale = {
      tier1: applyCommercialRounding(currentScale.tier1 * factor, params.roundingMode),
      tier20: applyCommercialRounding(currentScale.tier20 * factor, params.roundingMode),
      tier50: applyCommercialRounding(currentScale.tier50 * factor, params.roundingMode),
      tier80: applyCommercialRounding(currentScale.tier80 * factor, params.roundingMode),
    };
    saveStandardPriceScale(newScale);
  }

  const products = getLocalProducts();
  const now = new Date().toISOString();
  const updatedProducts = products.map((p) => {
    const catId = typeof p.category === 'object' ? p.category._id : p.category;
    const catSlug = typeof p.category === 'object' ? p.category.slug : p.category;
    const matchesCategory =
      !params.categoryId || catId === params.categoryId || catSlug === params.categoryId;

    if (!matchesCategory) return p;

    const nextPrice =
      params.updateComboScale && !params.categoryId && p.basePrice === currentScale.tier1
        ? newScale.tier1
        : applyCommercialRounding(p.basePrice * factor, params.roundingMode);

    return {
      ...p,
      basePrice: nextPrice,
      updatedAt: now,
    };
  });

  saveLocalProducts(updatedProducts);

  try {
    await fetch(`${API_URL}/admin/products/bulk-price`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
  } catch {}

  return { updatedProducts, newScale };
}

export async function bulkUpdateStandardPriceScale(
  newScale: StandardPriceScale
): Promise<{ updatedProducts: Product[]; newScale: StandardPriceScale }> {
  const previousScale = getStandardPriceScale();
  saveStandardPriceScale(newScale);

  const products = getLocalProducts();
  const now = new Date().toISOString();
  const updatedProducts = products.map((p) => {
    if (p.basePrice === previousScale.tier1) {
      return {
        ...p,
        basePrice: newScale.tier1,
        updatedAt: now,
      };
    }
    return p;
  });

  saveLocalProducts(updatedProducts);
  return { updatedProducts, newScale };
}

// ---- IMAGE UPLOAD (Cloudinary with client-side WebP compression fallback) ----
export async function uploadProductImageFile(file: File): Promise<string> {
  try {
    const sigRes = await fetch(`${API_URL}/upload/signature`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    if (sigRes.ok) {
      const sig = await sigRes.json();
      if (sig.cloudName && sig.uploadPreset) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('upload_preset', sig.uploadPreset);
        if (sig.folder) fd.append('folder', sig.folder);
        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
          { method: 'POST', body: fd }
        );
        if (cloudRes.ok) {
          const cloudData = await cloudRes.json();
          if (cloudData.secure_url) return cloudData.secure_url;
        }
      }
    }
  } catch {}

  // Client-side high-quality WebP compression fallback (max 900x900)
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido'));
      img.onload = () => {
        const MAX_DIM = 900;
        let w = img.width;
        let h = img.height;
        if (w > MAX_DIM || h > MAX_DIM) {
          if (w > h) {
            h = Math.round((h * MAX_DIM) / w);
            w = MAX_DIM;
          } else {
            w = Math.round((w * MAX_DIM) / h);
            h = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.84);
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// ---- CSV BULK UPSERT ----
export interface CsvProductRow {
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  stock: number;
  categoryNameOrSlug: string;
  images: string[];
  tags: string[];
  active: boolean;
  featured: boolean;
}

export async function bulkUpsertAdminProducts(rows: CsvProductRow[]): Promise<{
  updatedProducts: Product[];
  createdCount: number;
  updatedCount: number;
}> {
  const existing = [...getLocalProducts()];
  const categories = getLocalCategories();
  const now = new Date().toISOString();
  let createdCount = 0;
  let updatedCount = 0;

  const resolveCategory = (raw: string) => {
    const clean = (raw || '').trim().toLowerCase();
    const found =
      categories.find(
        (c) =>
          c.slug.toLowerCase() === clean ||
          c.name.toLowerCase() === clean ||
          clean.includes(c.slug.toLowerCase()) ||
          c.name.toLowerCase().includes(clean)
      ) || categories[0] || { _id: 'cat-1', name: 'Cortantes con Agarre', slug: 'cortantes' };
    return { _id: found._id, name: found.name, slug: found.slug };
  };

  const newlyCreated: Product[] = [];

  for (const row of rows) {
    if (!row.name.trim()) continue;
    const cat = resolveCategory(row.categoryNameOrSlug);
    const idx = existing.findIndex(
      (p) =>
        p.slug.toLowerCase() === row.slug.toLowerCase() ||
        p.name.trim().toLowerCase() === row.name.trim().toLowerCase()
    );

    if (idx >= 0) {
      const current = existing[idx];
      existing[idx] = {
        ...current,
        name: row.name.trim(),
        slug: row.slug || current.slug,
        description: row.description.trim() || current.description,
        basePrice: row.basePrice > 0 ? row.basePrice : current.basePrice,
        stock: row.stock >= 0 ? row.stock : current.stock,
        category: cat,
        images: row.images.length > 0 ? row.images : current.images,
        tags: row.tags.length > 0 ? row.tags : current.tags,
        active: row.active,
        featured: row.featured,
        updatedAt: now,
      };
      updatedCount++;
    } else {
      newlyCreated.push({
        _id: `mol-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slug: row.slug,
        name: row.name.trim(),
        description:
          row.description.trim() ||
          `Diseño propio Moldecito impreso en 3D con agarre trasero: ${row.name.trim()}.`,
        basePrice: row.basePrice > 0 ? row.basePrice : 2899,
        stock: row.stock >= 0 ? row.stock : 150,
        category: cat,
        images: row.images.length > 0 ? row.images : ['/assets/logo-moldecito.webp'],
        tags: row.tags,
        active: row.active,
        featured: row.featured,
        createdAt: now,
        updatedAt: now,
      });
      createdCount++;
    }
  }

  const finalProducts = [...newlyCreated, ...existing];
  saveLocalProducts(finalProducts);

  return {
    updatedProducts: finalProducts,
    createdCount,
    updatedCount,
  };
}

// ---- CATEGORIES ----
export async function fetchAdminCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_URL}/admin/categories`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    return getLocalCategories().sort((a, b) => a.order - b.order);
  }
}

export async function saveAdminCategory(
  category: Partial<Category> & { name: string; slug: string }
): Promise<Category> {
  const categories = getLocalCategories();
  if (category._id) {
    const next = categories.map((c) =>
      c._id === category._id ? { ...c, ...category } : c
    );
    saveLocalCategories(next);
    return next.find((c) => c._id === category._id)!;
  } else {
    const newCat: Category = {
      _id: `cat-${Date.now()}`,
      name: category.name,
      slug: category.slug,
      order: category.order ?? categories.length + 1,
      active: category.active ?? true,
    };
    saveLocalCategories([...categories, newCat]);
    return newCat;
  }
}

export async function deleteAdminCategory(id: string): Promise<void> {
  const categories = getLocalCategories();
  saveLocalCategories(categories.filter((c) => c._id !== id));
}

// ---- SETTINGS ----
export async function fetchAdminSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${API_URL}/admin/settings`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    return getLocalSettings();
  }
}

export async function updateAdminSettings(settings: SiteSettings): Promise<SiteSettings> {
  saveLocalSettings(settings);
  try {
    const res = await fetch(`${API_URL}/admin/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      const json = await res.json();
      return json.data;
    }
  } catch {}
  return settings;
}

// ---- CUSTOMERS (CRM) ----
export async function fetchAdminCustomers(params?: {
  search?: string;
  segment?: 'all' | 'recurrent' | 'wholesale';
}): Promise<CustomerRecord[]> {
  try {
    const url = new URL(`${API_URL}/admin/customers`);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.segment && params.segment !== 'all') {
      url.searchParams.set('segment', params.segment);
    }
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    // Derive unique customers automatically from all orders (sorted newest first)
    const orders = [...getLocalOrders()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const map = new Map<string, CustomerRecord>();

    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      const isPaidOrder = order.status !== 'pending_payment';
      const key =
        order.customer.email.trim().toLowerCase() ||
        order.customer.phone.replace(/\D/g, '');
      const existing = map.get(key);

      if (!existing) {
        map.set(key, {
          _id: `cust-${key}`,
          name: order.customer.name,
          email: order.customer.email,
          phone: order.customer.phone,
          address: order.shipping.address,
          city: order.shipping.city,
          zip: order.shipping.zip,
          zone: order.shipping.zone,
          ordersCount: isPaidOrder ? 1 : 0,
          pendingOrdersCount: isPaidOrder ? 0 : 1,
          totalSpent: isPaidOrder ? order.totals.total : 0,
          lastOrderAt: order.createdAt,
          lastOrderShortId: order.shortId,
        });
      } else {
        if (isPaidOrder) {
          existing.ordersCount += 1;
          existing.totalSpent += order.totals.total;
        } else {
          existing.pendingOrdersCount = (existing.pendingOrdersCount || 0) + 1;
        }
      }
    }

    let customers = Array.from(map.values());

    if (params?.segment === 'recurrent') {
      customers = customers.filter((c) => c.ordersCount >= 2);
    } else if (params?.segment === 'wholesale') {
      customers = customers.filter((c) => c.totalSpent >= 50000);
    }

    if (params?.search) {
      const q = params.search.toLowerCase();
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
      );
    }

    return customers;
  }
}

export async function fetchCustomerOrderHistory(
  email: string,
  phone: string
): Promise<Order[]> {
  try {
    const url = new URL(`${API_URL}/admin/customers/orders`);
    if (email) url.searchParams.set('email', email);
    if (phone) url.searchParams.set('phone', phone);
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPhone = (phone || '').replace(/\D/g, '');
    const allOrders = getLocalOrders();

    return allOrders
      .filter((o) => {
        const oEmail = o.customer.email.trim().toLowerCase();
        const oPhone = o.customer.phone.replace(/\D/g, '');
        return (
          (cleanEmail && oEmail === cleanEmail) ||
          (cleanPhone && oPhone === cleanPhone)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }
}
