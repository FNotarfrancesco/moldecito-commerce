import type {
  AdminUser,
  Order,
  OrderStatus,
  Product,
  Category,
  SiteSettings,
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
}): Promise<Order[]> {
  try {
    const url = new URL(`${API_URL}/admin/orders`);
    if (params?.status) url.searchParams.set('status', params.status);
    if (params?.search) url.searchParams.set('search', params.search);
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
