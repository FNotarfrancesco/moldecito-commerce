import type {
  Product,
  Category,
  SiteSettings,
  Order,
  CheckoutFormData,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Cloudinary image helper with fallback to local assets
export function getProductImageUrl(
  imagePathOrPublicId?: string,
  cloudName = 'moldecito',
  width = 800,
  height = 800
): string {
  if (!imagePathOrPublicId) {
    return '/assets/logo-moldecito.webp';
  }
  if (
    imagePathOrPublicId.startsWith('http://') ||
    imagePathOrPublicId.startsWith('https://') ||
    imagePathOrPublicId.startsWith('/') ||
    imagePathOrPublicId.startsWith('data:') ||
    imagePathOrPublicId.startsWith('blob:')
  ) {
    return imagePathOrPublicId;
  }
  // Cloudinary public ID
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,w_${width},h_${height},q_auto,f_auto/${imagePathOrPublicId}`;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  whatsappNumber: '5491131549457',
  shippingZones: [
    { name: 'Retiro en el taller (Lomas de Zamora, a 2 cuadras de la Municipalidad)', cost: 0, freeFrom: 0 },
    { name: 'Zona Sur 1 (Lomas de Zamora, Lanús, Alte. Brown)', cost: 4610, freeFrom: 60000 },
    { name: 'CABA y Zona Sur 2 (CABA, Avellaneda, Quilmes, E. Echeverría)', cost: 7370, freeFrom: 60000 },
    { name: 'Resto de GBA (Zona Oeste, Zona Norte, La Plata, Berazategui, Ezeiza, F. Varela)', cost: 10250, freeFrom: 60000 },
    { name: 'Interior del país (Correo Argentino)', cost: 10250, freeFrom: 100000 },
  ],
  volumeDiscounts: [
    { minQty: 20, pct: 24 },
    { minQty: 50, pct: 31 },
    { minQty: 80, pct: 41 },
  ],
  businessInfo: {
    name: 'Moldecito',
    address: 'Lomas de Zamora, Buenos Aires (a 2 cuadras de la Municipalidad)',
    email: 'contacto@moldecito.com.ar',
    phone: '+54 9 11 3154-9457',
  },
};

const TN_CDN = 'https://dcdn-us.mitiendanube.com/stores/005/970/560/products/';
const tnImg = (key: string) => `${TN_CDN}${key}-1024-1024.webp`;

// Fallback initial products with real Moldecito catalog data
export const MOCK_CATEGORIES: Category[] = [
  { _id: 'cat-1', name: 'Cortantes con Agarre', slug: 'cortantes', order: 1, active: true },
  { _id: 'cat-2', name: 'Sellos y Marcadores', slug: 'sellos', order: 2, active: true },
  { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs', order: 3, active: true },
  { _id: 'cat-4', name: 'Herramientas Repostería', slug: 'herramientas', order: 4, active: true },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    _id: 'mol-001',
    slug: 'kit-cortantes-galletitas-famosas-chocolina-oreo-sonrisa-rumba',
    name: 'Kit Cortantes Galletitas Famosas: Chocolina, Oreo, Sonrisa y Rumba',
    description:
      'Diseño propio Moldecito impreso en 3D con agarre trasero. Incluye los clásicos argentinos: Chocolina, Oreo, Sonrisa y Rumba. Sirve para galletitas, fondant, porcelana fría, arcilla y masa. Podés pedir el kit o combinar unidades sueltas.',
    images: [
      tnImg('moldecito-360064216-9741a63234799c45b817903179762402'),
      tnImg('d_nq_np_893026-mla112612404800_062026-f-68f2334376b65be47d17903777967908'),
      tnImg('resena-galletitas-famosas-chocolina-oreo-sonrisa-y-rumba-074bd157d6b02dcdd717903593802766-1024-1024-c4abf08af26d2b1ee117903777991033'),
    ],
    category: { _id: 'cat-1', name: 'Cortantes con Agarre', slug: 'cortantes' },
    basePrice: 2899,
    stock: 150,
    active: true,
    featured: true,
    tags: ['galletitas famosas', 'chocolina', 'oreo', 'sonrisa', 'rumba', 'cumple', 'cortantes'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-002',
    slug: 'kit-cortantes-sellos-mundial-argentina-x6',
    name: 'Kit Cortantes + Sellos Mundial Argentina x6',
    description:
      'Cortantes con sello y agarre trasero de la Selección Argentina: escudo AFA, Copa del Mundo, camiseta, pelota y Messi. Precio publicado por unidad (1 cortante + su sello). Combiná los modelos que quieras.',
    images: [
      tnImg('moldecito-359917027-fb96a3f7acfaa8151b17903044122956'),
      tnImg('resena-mundial-argentina-x6-2402908e593f7610d817903579116125-1024-1024-8f980a1319fe7bd36717903755734874'),
      tnImg('d_nq_np_612580-mla110126148194_042026-f-edd5223a18fb14468e17861473006338'),
    ],
    category: { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs' },
    basePrice: 2899,
    stock: 150,
    active: true,
    featured: true,
    tags: ['futbol', 'seleccion', 'argentina', 'messi', 'mundial', 'cumple'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-003',
    slug: 'abecedario-cortantes-arial-3cm-con-numeros',
    name: 'Abecedario Cortantes Arial 3cm con Números',
    description:
      'Abecedario completo de letras y números de 3cm para personalizar tortas, cookies y fondant con corte limpio y desmolde fácil.',
    images: [
      tnImg('moldecito-360063887-b6c643901e01dba25817903044457025'),
      tnImg('resena-abecedario-arial-3cm-c9a05917bd57df010b17903612201036-1024-1024-77557440e6485333f717903980116741'),
      tnImg('d_nq_np_940129-mla113795109465_062026-f-2392f89c674eb2a4a517862471433549'),
    ],
    category: { _id: 'cat-1', name: 'Cortantes con Agarre', slug: 'cortantes' },
    basePrice: 2899,
    stock: 120,
    active: true,
    featured: true,
    tags: ['letras', 'numeros', 'abecedario', 'arial', 'cumple'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-004',
    slug: 'kit-cortantes-sellos-mariposas-8cm',
    name: 'Kit Cortantes + Sellos Mariposas 8cm',
    description:
      'Cortantes con sello y agarre trasero de mariposas de 8cm. Ideales para Día de la Madre, primavera, cumpleaños y decoración de tortas.',
    images: [
      tnImg('moldecito-360063676-6e1d503c6e4473b86817903044332772'),
      tnImg('resena-mariposas-099e2af18ca7b70e0217903594155508-1024-1024-190f241493c882df1817903781861210'),
      tnImg('d_nq_np_922373-mla106277945885_012026-f-63e9265e04caf66f3b17862470273249'),
    ],
    category: { _id: 'cat-1', name: 'Cortantes con Agarre', slug: 'cortantes' },
    basePrice: 2899,
    stock: 140,
    active: true,
    featured: true,
    tags: ['animales', 'mariposas', 'especial', 'dia de la madre', 'naturaleza'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-005',
    slug: 'kit-6-scrappers-acrilico-20cm-para-tortas',
    name: 'Kit 6 Scrappers Acrílico 20cm para Tortas',
    description:
      'Herramientas de repostería profesional: set de 6 scrappers texturizadores en acrílico de 20cm para alisado y decoración de bordes de tortas en buttercream o ganache.',
    images: [
      tnImg('d_nq_np_2x_736548-mla115529606077_082026-f-5fa9a9233a9f697a2c17903159208438'),
      tnImg('resena-scrappers-20cm-x6-23a85417a3b0e34ac417903579507249-1024-1024-6bd8d1c125210fae7917903949405904'),
      tnImg('d_nq_np_2x_802030-mla113493121137_062026-f-270d77c4eaff5b025217903159214614'),
    ],
    category: { _id: 'cat-4', name: 'Herramientas Repostería', slug: 'herramientas' },
    basePrice: 2899,
    stock: 90,
    active: true,
    featured: true,
    tags: ['herramientas', 'scrappers', 'tortas', 'acrilico'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-006',
    slug: 'kit-cortantes-sellos-toy-story-8cm',
    name: 'Kit Cortantes + Sellos Toy Story 8cm',
    description:
      'Cortantes con sello y agarre trasero de Toy Story (8cm). Elegí las unidades que quieras o combiná con otros personajes.',
    images: [
      tnImg('toy-story-rosa-d72a07a380683aaf6017903039761173'),
      tnImg('resena-toy-story-ca5eac70e5e6f75c9f17903610608818-1024-1024-0d52087467f8009e1417904400506277'),
      tnImg('d_nq_np_892345-mla113947566116_072026-f-070222852e7fced75f17862478938529'),
    ],
    category: { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs' },
    basePrice: 2899,
    stock: 130,
    active: true,
    featured: true,
    tags: ['personajes', 'toy story', 'disney', 'cumple'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-007',
    slug: 'kit-cortantes-sellos-mickey-y-minnie',
    name: 'Kit Cortantes + Sellos Mickey y Minnie',
    description:
      'Clásico infaltable para cumpleaños infantiles: cortantes y sellos de Mickey y Minnie con agarre trasero ergonómico para marcar sin esfuerzo.',
    images: [
      tnImg('moldecito-360063630-cd7fc23885bf2fb08e17903044282269'),
      tnImg('mickey_x5-5452afc4e77b3abda917903775978338'),
      tnImg('resena-mickey-y-minnie-67cd9e491ea84073bf17903580592995-1024-1024-758d95fbe59a9cf09a17903781835325'),
    ],
    category: { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs' },
    basePrice: 2899,
    stock: 160,
    active: true,
    featured: true,
    tags: ['personajes', 'mickey', 'minnie', 'cumple', 'disney'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-008',
    slug: 'kit-cortantes-sellos-harry-potter-8cm',
    name: 'Kit Cortantes + Sellos Harry Potter 8cm',
    description:
      'Cortantes y sellos de Harry Potter de 8cm con agarre trasero patentado. Detalles súper definidos en masa de galletitas, fondant o porcelana.',
    images: [
      tnImg('moldecito-360064287-8427c1b3dec9f6262217903044717230'),
      tnImg('hp_esc-dc4e30b71b6f9431e817903775947562'),
      tnImg('resena-harry-potter-4850a7cc6daf0f4f1f17903608493356-1024-1024-11c32ae55c79927f3c17903781406110'),
    ],
    category: { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs' },
    basePrice: 2899,
    stock: 120,
    active: true,
    featured: true,
    tags: ['personajes', 'harry potter', 'peliculas', 'cumple'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-009',
    slug: 'kit-cortantes-animales-de-la-selva-8cm',
    name: 'Kit Cortantes Animales de la Selva 8cm',
    description:
      'Cortantes con sello y agarre trasero de animales de la selva (león, jirafa, mono, elefante, cebra, hipopótamo) de 8cm.',
    images: [
      tnImg('moldecito-360064458-ea4cc3e7d4963ccf4b17903044848590'),
      tnImg('d_nq_np_973208-mla114200177761_072026-f-d5dcf4171cbd1cecc217862478047504'),
    ],
    category: { _id: 'cat-1', name: 'Cortantes con Agarre', slug: 'cortantes' },
    basePrice: 2899,
    stock: 110,
    active: true,
    featured: false,
    tags: ['animales', 'selva', 'cumple', 'naturaleza'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-010',
    slug: 'kit-cortantes-escudos-futbol-argentino-x5',
    name: 'Kit Cortantes Escudos de Fútbol Argentino x5',
    description:
      'Cortantes con sello de alta precisión de los escudos del fútbol argentino con agarre trasero para un desmolde impecable.',
    images: [
      tnImg('moldecito-360064001-2afec0c59d3c5b196e17903044544738'),
      tnImg('resena-escudos-de-futbol-x5-196419aee7856a772317903595454709-1024-1024-c1cd496bf3bae3652b17904410966176'),
    ],
    category: { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs' },
    basePrice: 2899,
    stock: 100,
    active: true,
    featured: false,
    tags: ['futbol', 'escudos', 'cumple', 'deportes'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-011',
    slug: 'sellos-de-frases-5cm-ceramica-arcilla-masa',
    name: 'Sellos de Frases 5cm para Galletitas, Cerámica y Masa',
    description:
      'Sellos marcadores de frases especiales (Día de la Madre, Fechas Especiales y dedicatorias) de 5cm con agarre trasero.',
    images: [
      tnImg('d_nq_np_665350-mla114201524151_072026-f-936a22eeeac9d4a74617862471939041'),
      tnImg('resena-sellos-de-frases-5cm-a61cb91ae8d8faf1e017903698785440-1024-1024-8ab5af69793bee27dc17904400582891'),
    ],
    category: { _id: 'cat-2', name: 'Sellos y Marcadores', slug: 'sellos' },
    basePrice: 2899,
    stock: 140,
    active: true,
    featured: false,
    tags: ['especial', 'sellos', 'dia de la madre', 'frases'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'mol-012',
    slug: 'kit-cortantes-sellos-superheroes-marvel-dc',
    name: 'Kit Cortantes + Sellos Superhéroes Marvel y DC 8,5cm',
    description:
      'Cortantes con sello y agarre trasero de Spiderman, Batman, Capitán América y superhéroes favoritos (8,5cm).',
    images: [
      tnImg('moldecito-360064363-4e251f67bb4c46c0d517903103115597'),
      tnImg('d_nq_np_659424-mla111756766809_052026-f-0344facd32ba91d5a917862476409222'),
    ],
    category: { _id: 'cat-3', name: 'Kits Temáticos', slug: 'packs' },
    basePrice: 2899,
    stock: 130,
    active: true,
    featured: false,
    tags: ['personajes', 'spiderman', 'superheroes', 'marvel', 'cumple'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const STORAGE_PRODUCTS_KEY = 'moldecito_admin_products';
const STORAGE_CATEGORIES_KEY = 'moldecito_admin_categories';
const STORAGE_SETTINGS_KEY = 'moldecito_admin_settings';
const STORAGE_ORDERS_KEY = 'moldecito_admin_orders';

export function getLocalProducts(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRODUCTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return MOCK_PRODUCTS;
}

export function saveLocalProducts(products: Product[]) {
  try {
    localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(products));
  } catch {}
}

export function getLocalCategories(): Category[] {
  try {
    const raw = localStorage.getItem(STORAGE_CATEGORIES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return MOCK_CATEGORIES;
}

export function saveLocalCategories(categories: Category[]) {
  try {
    localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
  } catch {}
}

export function getLocalSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_SETTINGS;
}

export function saveLocalSettings(settings: SiteSettings) {
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

export const INITIAL_MOCK_ORDERS: Order[] = [
  {
    _id: 'ord-001',
    shortId: 'PED-8492L',
    items: [
      {
        productId: 'mol-001',
        name: 'Kit Cortantes Galletitas Famosas: Chocolina, Oreo, Sonrisa y Rumba',
        qty: 12,
        unitPrice: 2899,
        discountPct: 24,
        lineTotal: 12 * 2199,
      },
      {
        productId: 'mol-002',
        name: 'Kit Cortantes + Sellos Mundial Argentina x6',
        qty: 10,
        unitPrice: 2899,
        discountPct: 24,
        lineTotal: 10 * 2199,
      },
    ],
    customer: {
      name: 'Valeria Gómez',
      phone: '+54 9 11 4582-9910',
      email: 'valeria.pasteleria@gmail.com',
    },
    shipping: {
      address: 'Av. Meeks 420, Piso 2 B',
      city: 'Lomas de Zamora',
      zip: '1832',
      zone: 'Zona Sur 1 (Lomas de Zamora, Lanús, Alte. Brown)',
      cost: 4610,
    },
    notes: 'De los 10 del Mundial quiero 4 de Messi, 3 de la Copa y 3 del escudo AFA.',
    totals: {
      subtotal: 22 * 2899,
      discount: 22 * 700,
      shipping: 4610,
      total: 22 * 2199 + 4610,
    },
    status: 'in_production',
    statusHistory: [
      { status: 'pending_payment', at: new Date(Date.now() - 86400000 * 2).toISOString(), by: 'customer' },
      { status: 'paid', at: new Date(Date.now() - 86400000 * 1.5).toISOString(), by: 'admin' },
      { status: 'in_production', at: new Date(Date.now() - 86400000 * 0.5).toISOString(), by: 'admin' },
    ],
    whatsappSentAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    paidAt: new Date(Date.now() - 86400000 * 1.5).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 0.5).toISOString(),
  },
  {
    _id: 'ord-002',
    shortId: 'PED-9104M',
    items: [
      {
        productId: 'mol-003',
        name: 'Abecedario Cortantes Arial 3cm con Números',
        qty: 1,
        unitPrice: 2899,
        discountPct: 0,
        lineTotal: 2899,
      },
      {
        productId: 'mol-004',
        name: 'Kit Cortantes + Sellos Mariposas 8cm',
        qty: 4,
        unitPrice: 2899,
        discountPct: 0,
        lineTotal: 4 * 2899,
      },
    ],
    customer: {
      name: 'Marta Rodríguez',
      phone: '+54 9 11 6120-3348',
      email: 'martita.tortas@hotmail.com',
    },
    shipping: {
      address: 'Retiro por taller',
      city: 'Lomas de Zamora',
      zip: '1832',
      zone: 'Retiro en el taller (Lomas de Zamora, a 2 cuadras de la Municipalidad)',
      cost: 0,
    },
    notes: 'Paso a retirar el jueves por la tarde.',
    totals: {
      subtotal: 5 * 2899,
      discount: 0,
      shipping: 0,
      total: 5 * 2899,
    },
    status: 'pending_payment',
    statusHistory: [
      { status: 'pending_payment', at: new Date(Date.now() - 3600000 * 4).toISOString(), by: 'customer' },
    ],
    whatsappSentAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    _id: 'ord-003',
    shortId: 'PED-7731K',
    items: [
      {
        productId: 'mol-005',
        name: 'Kit Cortantes + Sellos Toy Story 8cm',
        qty: 25,
        unitPrice: 2899,
        discountPct: 31,
        lineTotal: 25 * 1999,
      },
      {
        productId: 'mol-007',
        name: 'Kit Cortantes + Sellos Animales del Bosque 7cm',
        qty: 30,
        unitPrice: 2899,
        discountPct: 31,
        lineTotal: 30 * 1999,
      },
    ],
    customer: {
      name: 'Claudia Sosa (Cotillón Dulce Mundo)',
      phone: '+54 9 11 5019-7821',
      email: 'dulcemundo.cotillon@gmail.com',
    },
    shipping: {
      address: 'Av. Rivadavia 6840',
      city: 'CABA',
      zip: '1406',
      zone: 'CABA y Zona Sur 2 (CABA, Avellaneda, Quilmes, E. Echeverría)',
      cost: 0,
    },
    notes: 'Surtido parejo de todos los personajes para reventa.',
    totals: {
      subtotal: 55 * 2899,
      discount: 55 * 900,
      shipping: 0,
      total: 55 * 1999,
    },
    status: 'shipped',
    statusHistory: [
      { status: 'pending_payment', at: new Date(Date.now() - 86400000 * 5).toISOString(), by: 'customer' },
      { status: 'paid', at: new Date(Date.now() - 86400000 * 4.5).toISOString(), by: 'admin' },
      { status: 'in_production', at: new Date(Date.now() - 86400000 * 3).toISOString(), by: 'admin' },
      { status: 'shipped', at: new Date(Date.now() - 86400000 * 1).toISOString(), by: 'admin' },
    ],
    whatsappSentAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    paidAt: new Date(Date.now() - 86400000 * 4.5).toISOString(),
    shippedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

export function getLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return INITIAL_MOCK_ORDERS;
}

export function saveLocalOrders(orders: Order[]) {
  try {
    localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
  } catch {}
}

export async function fetchProducts(params?: {
  category?: string;
  search?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
}): Promise<{ data: Product[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
  try {
    const url = new URL(`${API_URL}/products`);
    if (params?.category) url.searchParams.set('category', params.category);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.featured !== undefined) url.searchParams.set('featured', String(params.featured));
    if (params?.page) url.searchParams.set('page', String(params.page));
    if (params?.limit) url.searchParams.set('limit', String(params.limit));
    if (params?.sort) url.searchParams.set('sort', params.sort);

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json;
  } catch (err) {
    console.warn('API error fetching products, using local fallback:', err);
    let filtered = getLocalProducts().filter((p) => p.active);
    if (params?.featured) {
      filtered = filtered.filter((p) => p.featured);
    }
    if (params?.category) {
      filtered = filtered.filter(
        (p) =>
          (typeof p.category === 'object' && p.category.slug === params.category) ||
          p.category === params.category
      );
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    const getEffectivePrice = (p: Product) =>
      typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.basePrice
        ? p.salePrice
        : p.basePrice;

    if (params?.sort === 'basePrice') {
      filtered.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (params?.sort === '-basePrice') {
      filtered.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return {
      data: filtered,
      pagination: {
        page: params?.page || 1,
        limit: params?.limit || 20,
        total: filtered.length,
        pages: 1,
      },
    };
  }
}

export async function fetchFeaturedProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${API_URL}/products/featured`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn('API error fetching featured products, using local fallback:', err);
    return getLocalProducts().filter((p) => p.active && p.featured);
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API_URL}/products/${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn(`API error fetching product ${slug}, using local fallback:`, err);
    return getLocalProducts().find((p) => p.slug === slug) || null;
  }
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_URL}/categories`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn('API error fetching categories, using local fallback:', err);
    return getLocalCategories().filter((c) => c.active).sort((a, b) => a.order - b.order);
  }
}

export async function fetchSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${API_URL}/settings`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn('API error fetching settings, using local settings fallback:', err);
    return getLocalSettings();
  }
}

export async function createOrderDraft(data: {
  items: { productId: string; qty: number }[];
  customer: CheckoutFormData['customer'];
  shipping: CheckoutFormData['shipping'];
  notes?: string;
}): Promise<{ orderId: string; whatsappUrl: string; message: string }> {
  try {
    const res = await fetch(`${API_URL}/orders/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson.message || `Error al procesar el pedido (${res.status})`);
    }
    return await res.json();
  } catch (err: any) {
    console.warn('API createOrderDraft fallback to local store:', err);
    const allProducts = getLocalProducts();
    const settings = getLocalSettings();
    const totalQty = data.items.reduce((acc, i) => acc + i.qty, 0);

    let subtotal = 0;
    let discount = 0;
    const orderItems = data.items.map((item) => {
      const prod = allProducts.find((p) => p._id === item.productId);
      const baseUnitPrice = prod?.basePrice || 2899;
      const offerUnitPrice =
        prod?.salePrice && prod.salePrice > 0 && prod.salePrice < baseUnitPrice
          ? prod.salePrice
          : baseUnitPrice;
      const tierUnitPrice =
        baseUnitPrice === 2899
          ? totalQty >= 80
            ? 1699
            : totalQty >= 50
            ? 1999
            : totalQty >= 20
            ? 2199
            : 2899
          : baseUnitPrice;
      const effectiveUnit = Math.min(offerUnitPrice, tierUnitPrice);
      const lineSubtotal = baseUnitPrice * item.qty;
      const lineTotal = effectiveUnit * item.qty;
      subtotal += lineSubtotal;
      discount += lineSubtotal - lineTotal;

      return {
        productId: item.productId,
        name: prod?.name || 'Molde Moldecito',
        qty: item.qty,
        unitPrice: effectiveUnit,
        discountPct: Math.round(((baseUnitPrice - effectiveUnit) / baseUnitPrice) * 100),
        lineTotal,
      };
    });

    const zoneObj = settings.shippingZones.find((z) => z.name === data.shipping.zone);
    const netSubtotal = subtotal - discount;
    const shippingCost = zoneObj ? (netSubtotal >= zoneObj.freeFrom ? 0 : zoneObj.cost) : 0;
    const total = netSubtotal + shippingCost;

    const shortId = `PED-${Date.now().toString(36).slice(-3).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;
    const nowIso = new Date().toISOString();

    const newOrder: Order = {
      _id: `ord-${Date.now()}`,
      shortId,
      items: orderItems,
      customer: data.customer,
      shipping: { ...data.shipping, cost: shippingCost },
      notes: data.notes,
      totals: { subtotal, discount, shipping: shippingCost, total },
      status: 'pending_payment',
      statusHistory: [{ status: 'pending_payment', at: nowIso, by: 'customer' }],
      whatsappSentAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const existingOrders = getLocalOrders();
    saveLocalOrders([newOrder, ...existingOrders]);

    const itemLines = orderItems
      .map((i) => `- ${i.name} x${i.qty} = $${i.lineTotal.toLocaleString('es-AR')}`)
      .join('\n');

    const text = encodeURIComponent(
      `Hola Moldecito! Quiero encargar el pedido *#${shortId}* (${totalQty} u. en total).\n\n` +
        `*Productos:*\n${itemLines}\n\n` +
        (discount > 0 ? `*Descuento aplicado:* -$${discount.toLocaleString('es-AR')}\n` : '') +
        `*Envío:* ${shippingCost === 0 ? 'Gratis' : `$${shippingCost.toLocaleString('es-AR')}`}\n` +
        `*TOTAL: $${total.toLocaleString('es-AR')}*\n\n` +
        `*Cliente:* ${data.customer.name} (${data.customer.phone})\n` +
        `*Entrega:* ${data.shipping.address}, ${data.shipping.city} (CP ${data.shipping.zip}) - ${data.shipping.zone}\n` +
        (data.notes ? `*Notas:* ${data.notes}\n` : '')
    );
    const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${text}`;
    return {
      orderId: shortId,
      whatsappUrl,
      message: 'Pedido preparado. Conectando con WhatsApp...',
    };
  }
}

export async function fetchOrderTracking(shortId: string): Promise<Order | null> {
  const cleanId = shortId.trim().toUpperCase();
  try {
    const res = await fetch(`${API_URL}/orders/${encodeURIComponent(cleanId)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn(`API error tracking ${cleanId}, checking local orders store:`, err);
    const localOrders = getLocalOrders();
    return localOrders.find((o) => o.shortId.toUpperCase() === cleanId) || null;
  }
}

