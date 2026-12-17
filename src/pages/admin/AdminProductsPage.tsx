import React, { useEffect, useRef, useState } from 'react';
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
  Percent,
  Upload,
  Download,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
} from 'lucide-react';
import type { Product, Category } from '../../types';
import {
  fetchAdminProducts,
  fetchAdminCategories,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  bulkUpdatePricesByPercentage,
  bulkUpdateStandardPriceScale,
  uploadProductImageFile,
  bulkUpsertAdminProducts,
  type CsvProductRow,
} from '../../lib/adminApi';
import { getProductImageUrl } from '../../lib/api';
import {
  formatCurrency,
  getStandardPriceScale,
  applyCommercialRounding,
  getProductOffer,
} from '../../lib/orderUtils';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Parse CSV text supporting both ';' (Spanish Excel) and ',' delimiters and quoted multiline cells
function parseCsvText(csvText: string): Record<string, string>[] {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  // Auto-detect delimiter from first line outside quotes
  const firstLine = cleanText.split(/\r?\n/)[0] || '';
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = semiCount >= commaCount && semiCount > 0 ? ';' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) =>
    h
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
  );

  const records: Record<string, string>[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.every((cell) => !cell)) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = row[idx] ?? '';
    });
    records.push(obj);
  }
  return records;
}

// Convert parsed CSV records (either Moldecito CSV or Tiendanube CSV export) into CsvProductRow[]
function mapCsvRecordsToProductRows(
  records: Record<string, string>[],
  defaultBasePrice: number
): CsvProductRow[] {
  const result: CsvProductRow[] = [];
  const seenSlugs = new Set<string>();

  for (const rec of records) {
    const name =
      rec['nombre'] ||
      rec['name'] ||
      rec['titulo'] ||
      rec['producto'] ||
      '';
    if (!name.trim()) continue;

    const rawSlug =
      rec['slug'] ||
      rec['identificador de url'] ||
      rec['url'] ||
      slugify(name);
    const slug = slugify(rawSlug) || slugify(name);

    // Tiendanube exports multiple rows per variant sharing the same slug; merge or skip duplicate variant rows
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const rawPrice =
      rec['precio'] ||
      rec['precio promocional'] ||
      rec['price'] ||
      rec['baseprice'] ||
      '';
    const parsedPrice = Number(
      rawPrice.replace(/[^0-9.,]/g, '').replace(/\./g, '').replace(',', '.')
    );
    const basePrice =
      !isNaN(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : defaultBasePrice;

    const rawStock = rec['stock'] || rec['cantidad'] || '150';
    const parsedStock = parseInt(rawStock.replace(/[^0-9]/g, ''), 10);
    const stock = !isNaN(parsedStock) ? parsedStock : 150;

    const categoryNameOrSlug =
      rec['categoria'] ||
      rec['categorias'] ||
      rec['category'] ||
      'Cortantes con Agarre';

    const rawDesc =
      rec['descripcion'] ||
      rec['description'] ||
      '';
    const description = stripHtml(rawDesc);

    const rawImages =
      rec['imagenes'] ||
      rec['imagen'] ||
      rec['url de las imagenes'] ||
      rec['imagen 1'] ||
      rec['images'] ||
      '';
    const images = rawImages
      .split(/[|,\s]+/)
      .map((u) => u.trim())
      .filter((u) => u.startsWith('http://') || u.startsWith('https://') || u.startsWith('/'));

    const rawTags =
      rec['etiquetas'] ||
      rec['tags'] ||
      '';
    const tags = rawTags
      .split(/[,;|]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const rawActive = (
      rec['visible'] ||
      rec['mostrar en tienda'] ||
      rec['activo'] ||
      'si'
    ).toLowerCase();
    const active = !['no', 'false', '0', 'pausado', 'oculto'].includes(rawActive);

    const rawFeatured = (
      rec['destacado'] ||
      rec['featured'] ||
      'no'
    ).toLowerCase();
    const featured = ['si', 'sí', 'true', '1'].includes(rawFeatured);

    result.push({
      slug,
      name: name.trim(),
      description,
      basePrice,
      stock,
      categoryNameOrSlug,
      images,
      tags,
      active,
      featured,
    });
  }

  return result;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Drag & Drop Image Upload state inside Product Modal
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);

  // CSV Import state
  const [isDraggingCsv, setIsDraggingCsv] = useState(false);
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [csvPreviewRows, setCsvPreviewRows] = useState<CsvProductRow[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Bulk Price Updater state
  const [bulkMode, setBulkMode] = useState<'pct' | 'scale'>('pct');
  const [bulkPct, setBulkPct] = useState<number>(15);
  const [bulkCategory, setBulkCategory] = useState<string>('');
  const [bulkRounding, setBulkRounding] = useState<'99' | '50' | '100' | 'exact'>('99');
  const [scaleForm, setScaleForm] = useState(() => getStandardPriceScale());

  const [form, setForm] = useState<{
    name: string;
    slug: string;
    description: string;
    basePrice: number;
    hasOffer: boolean;
    salePrice: number;
    offerPct: number;
    stock: number;
    category: string;
    images: string[];
    tagsInput: string;
    active: boolean;
    featured: boolean;
  }>({
    name: '',
    slug: '',
    description: '',
    basePrice: 2899,
    hasOffer: false,
    salePrice: 2299,
    offerPct: 20,
    stock: 150,
    category: 'cat-1',
    images: [],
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

  // Lock background page scroll while any modal is open
  useEffect(() => {
    if (modalOpen || bulkPriceOpen || csvModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalOpen, bulkPriceOpen, csvModalOpen]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const openCreateModal = () => {
    const scale = getStandardPriceScale();
    setEditingProduct(null);
    setManualImageUrl('');
    setForm({
      name: '',
      slug: '',
      description: '',
      basePrice: scale.tier1,
      hasOffer: false,
      salePrice: Math.round(scale.tier1 * 0.8),
      offerPct: 20,
      stock: 150,
      category: categories[0]?._id || 'cat-1',
      images: [],
      tagsInput: '',
      active: true,
      featured: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setManualImageUrl('');
    const catId =
      typeof product.category === 'object' ? product.category._id : product.category;
    const offer = getProductOffer(product);
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      basePrice: product.basePrice,
      hasOffer: offer.hasOffer,
      salePrice: offer.hasOffer ? offer.effectiveBasePrice : Math.round(product.basePrice * 0.8),
      offerPct: offer.hasOffer ? offer.discountPct : 20,
      stock: product.stock ?? 150,
      category: catId,
      images: product.images && product.images.length > 0 ? [...product.images] : [],
      tagsInput: (product.tags || []).join(', '),
      active: product.active,
      featured: product.featured,
    });
    setModalOpen(true);
  };

  // Handle Drag & Drop or file input selection for product images
  const handleImageFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const validFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) return;

    setUploadingImage(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of validFiles) {
        const url = await uploadProductImageFile(file);
        uploadedUrls.push(url);
      }
      setForm((prev) => {
        // Auto-suggest product title from first uploaded image filename if name is still empty
        let nextName = prev.name;
        let nextSlug = prev.slug;
        if (!nextName.trim() && validFiles[0]) {
          const baseName = validFiles[0].name
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .replace(/\b\w/g, (l) => l.toUpperCase());
          nextName = baseName;
          nextSlug = slugify(baseName);
        }
        return {
          ...prev,
          name: nextName,
          slug: nextSlug,
          images: [...prev.images, ...uploadedUrls],
        };
      });
    } catch (err: any) {
      alert(err.message || 'No se pudo procesar la imagen');
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const handleAddManualUrl = () => {
    const clean = manualImageUrl.trim();
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, clean],
    }));
    setManualImageUrl('');
  };

  const handleRemoveImageAt = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handleSetPrimaryImage = (idx: number) => {
    if (idx === 0) return;
    setForm((prev) => {
      const copy = [...prev.images];
      const [chosen] = copy.splice(idx, 1);
      return {
        ...prev,
        images: [chosen, ...copy],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSlug = form.slug.trim() || slugify(form.name);
    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const pendingManual = manualImageUrl.trim() ? [manualImageUrl.trim()] : [];
    const combinedImages = [...form.images, ...pendingManual];
    const images =
      combinedImages.length > 0 ? combinedImages : ['/assets/logo-moldecito.webp'];

    const basePriceNum = Number(form.basePrice) || 2899;
    const validSalePrice =
      form.hasOffer && Number(form.salePrice) > 0 && Number(form.salePrice) < basePriceNum
        ? Number(form.salePrice)
        : undefined;

    if (editingProduct) {
      const updated = await updateAdminProduct(editingProduct._id, {
        name: form.name.trim(),
        slug: finalSlug,
        description: form.description.trim(),
        basePrice: basePriceNum,
        salePrice: validSalePrice,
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
        basePrice: basePriceNum,
        salePrice: validSalePrice,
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

  // ---- CSV EXPORT / IMPORT ----
  const handleExportCsv = (templateOnly = false) => {
    const headers = [
      'Slug',
      'Nombre',
      'Categoria',
      'Precio',
      'Stock',
      'Visible',
      'Destacado',
      'Etiquetas',
      'Imagenes',
      'Descripcion',
    ];

    const escapeCell = (val: string | number) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const sourceList: Product[] = templateOnly
      ? products.slice(0, 2)
      : products;

    const lines = [headers.join(';')];
    for (const p of sourceList) {
      const catName =
        typeof p.category === 'object'
          ? p.category.name
          : categories.find((c) => c._id === p.category)?.name || 'Cortantes con Agarre';
      const externalImgs = (p.images || []).filter((img) => !img.startsWith('data:'));

      lines.push(
        [
          escapeCell(p.slug),
          escapeCell(p.name),
          escapeCell(catName),
          escapeCell(p.basePrice),
          escapeCell(p.stock ?? 150),
          escapeCell(p.active ? 'SI' : 'NO'),
          escapeCell(p.featured ? 'SI' : 'NO'),
          escapeCell((p.tags || []).join(', ')),
          escapeCell(externalImgs.join(' | ')),
          escapeCell(p.description),
        ].join(';')
      );
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = templateOnly
      ? 'plantilla-productos-moldecito.csv'
      : `moldecito-productos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileSelected = (file: File | undefined) => {
    if (!file) return;
    setCsvError(null);
    setCsvFileName(file.name);

    const reader = new FileReader();
    reader.onerror = () => setCsvError('No se pudo leer el archivo CSV.');
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const records = parseCsvText(text);
        if (records.length === 0) {
          setCsvError(
            'El archivo no contiene filas válidas. Asegurate de subir un archivo .CSV separado por punto y coma (;) o coma (,).'
          );
          setCsvPreviewRows([]);
          return;
        }
        const scale = getStandardPriceScale();
        const mapped = mapCsvRecordsToProductRows(records, scale.tier1);
        if (mapped.length === 0) {
          setCsvError(
            'No encontramos la columna "Nombre" en el CSV. Descargá la plantilla de ejemplo o exportá el CSV desde Tiendanube.'
          );
          setCsvPreviewRows([]);
          return;
        }
        setCsvPreviewRows(mapped);
      } catch (err: any) {
        setCsvError(err.message || 'Error al procesar el archivo CSV.');
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleConfirmCsvImport = async () => {
    if (csvPreviewRows.length === 0) return;
    setImportingCsv(true);
    try {
      const { updatedProducts, createdCount, updatedCount } =
        await bulkUpsertAdminProducts(csvPreviewRows);
      setProducts(updatedProducts);
      setCsvModalOpen(false);
      setCsvPreviewRows([]);
      setCsvFileName('');
      showNotice(
        `Importación lista: ${createdCount} nuevos y ${updatedCount} actualizados`
      );
    } finally {
      setImportingCsv(false);
    }
  };

  const openBulkPriceModal = () => {
    setScaleForm(getStandardPriceScale());
    setBulkPriceOpen(true);
  };

  const handleApplyBulkPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkMode === 'pct') {
      const { updatedProducts, newScale } = await bulkUpdatePricesByPercentage({
        percentage: Number(bulkPct) || 0,
        categoryId: bulkCategory || undefined,
        roundingMode: bulkRounding,
        updateComboScale: !bulkCategory,
      });
      setProducts(updatedProducts);
      setScaleForm(newScale);
      showNotice(
        `Precios actualizados (${bulkPct > 0 ? `+${bulkPct}%` : `${bulkPct}%`}) correctamente`
      );
    } else {
      const { updatedProducts, newScale } = await bulkUpdateStandardPriceScale({
        tier1: Number(scaleForm.tier1) || 2899,
        tier20: Number(scaleForm.tier20) || 2199,
        tier50: Number(scaleForm.tier50) || 1999,
        tier80: Number(scaleForm.tier80) || 1699,
      });
      setProducts(updatedProducts);
      setScaleForm(newScale);
      showNotice(
        `Nueva escala aplicada (${formatCurrency(newScale.tier1)} / ${formatCurrency(newScale.tier20)} / ${formatCurrency(newScale.tier50)} / ${formatCurrency(newScale.tier80)})`
      );
    }
    setBulkPriceOpen(false);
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
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
            Catálogo
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
            Productos ({filteredProducts.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {feedback && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
              <CheckCircle2 size={16} />
              <span>{feedback}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setCsvError(null);
              setCsvPreviewRows([]);
              setCsvFileName('');
              setCsvModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#FBE4EE] hover:bg-[#F49BC2] text-[#d84e85] hover:text-white border border-[#F49BC2]/50 text-xs sm:text-sm font-extrabold uppercase tracking-wider transition shadow-2xs"
          >
            <FileSpreadsheet size={16} />
            <span>Importar / Exportar CSV</span>
          </button>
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
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200/80 shadow-2xs flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2">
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

        <div className="relative w-full lg:w-60 flex-shrink-0">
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
                      <td className="py-3.5 px-5">
                        {(() => {
                          const offer = getProductOffer(product);
                          return offer.hasOffer ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-[#d84e85] whitespace-nowrap">
                                  {formatCurrency(offer.effectiveBasePrice)}
                                </span>
                                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-[#FBE4EE] text-[#d84e85] text-[11px] font-extrabold uppercase whitespace-nowrap leading-none">
                                  -{offer.discountPct}% OFF
                                </span>
                              </div>
                              <div className="text-xs text-gray-400 line-through whitespace-nowrap">
                                {formatCurrency(offer.originalPrice)}
                              </div>
                            </div>
                          ) : (
                            <span className="font-extrabold text-gray-900 whitespace-nowrap">
                              {formatCurrency(product.basePrice)}
                            </span>
                          );
                        })()}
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

      {/* Create / Edit Product Modal with Drag & Drop Image Upload */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto space-y-5">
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
              {/* Drag & Drop Photos Zone */}
              <div className="space-y-2.5">
                <label className="block text-sm font-bold text-gray-800">
                  Fotos del Producto (Arrastrá desde tu PC o hacé clic) *
                </label>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(false);
                    handleImageFilesSelected(e.dataTransfer.files);
                  }}
                  onClick={() => imageInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition ${
                    isDraggingImage
                      ? 'border-[#d84e85] bg-[#FBE4EE]/60'
                      : 'border-gray-300 hover:border-[#F49BC2] bg-gray-50/70 hover:bg-[#FBE4EE]/25'
                  }`}
                >
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleImageFilesSelected(e.target.files)}
                  />
                  {uploadingImage ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-2 text-[#d84e85]">
                      <Loader2 size={24} className="animate-spin" />
                      <span className="text-xs sm:text-sm font-bold">
                        Procesando y optimizando fotos...
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-11 h-11 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center">
                        <ImagePlus size={22} />
                      </div>
                      <div className="text-sm font-extrabold text-[#262124]">
                        Arrastrá una o varias fotos acá, o hacé clic para buscarlas en tu PC
                      </div>
                      <p className="text-xs text-gray-500">
                        Soporta JPG, PNG y WebP • Se comprimen automáticamente
                      </p>
                    </div>
                  )}
                </div>

                {/* Gallery Thumbnails Preview */}
                {form.images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-1">
                    {form.images.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className={`relative group rounded-xl overflow-hidden border-2 aspect-square bg-gray-50 ${
                          idx === 0 ? 'border-[#d84e85]' : 'border-gray-200'
                        }`}
                      >
                        <img
                          src={getProductImageUrl(imgUrl)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#d84e85] text-white text-[10px] font-extrabold uppercase">
                            Portada
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(idx)}
                            className="absolute bottom-1.5 left-1.5 right-1.5 py-1 rounded-lg bg-black/75 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition"
                          >
                            Hacer portada
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImageAt(idx)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 transition"
                          title="Quitar foto"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Optional manual URL input */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={manualImageUrl}
                    onChange={(e) => setManualImageUrl(e.target.value)}
                    placeholder="O pegá un link de imagen (https://...)"
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                  />
                  {manualImageUrl.trim() && (
                    <button
                      type="button"
                      onClick={handleAddManualUrl}
                      className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800"
                    >
                      Sumar link
                    </button>
                  )}
                </div>
              </div>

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
                    onChange={(e) => {
                      const nextBase = Number(e.target.value) || 0;
                      const nextSale = Math.max(
                        1,
                        Math.round(nextBase * (1 - (form.offerPct || 20) / 100))
                      );
                      setForm({
                        ...form,
                        basePrice: nextBase,
                        salePrice: form.hasOffer ? nextSale : form.salePrice,
                      });
                    }}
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

              {/* Promotional Offer / Discount Box */}
              <div className="p-4 rounded-2xl bg-[#FBE4EE]/50 border border-[#F49BC2]/45 space-y-3.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.hasOffer}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const pct = form.offerPct || 20;
                        const computedSale = Math.max(
                          1,
                          Math.round(form.basePrice * (1 - pct / 100))
                        );
                        setForm({
                          ...form,
                          hasOffer: checked,
                          salePrice:
                            form.salePrice > 0 && form.salePrice < form.basePrice
                              ? form.salePrice
                              : computedSale,
                        });
                      }}
                      className="w-4 h-4 accent-[#d84e85]"
                    />
                    <span className="text-sm font-extrabold text-[#262124]">
                      Poner este producto en oferta (% OFF)
                    </span>
                  </div>
                  {form.hasOffer && form.salePrice < form.basePrice && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#d84e85] text-white text-xs font-extrabold uppercase">
                      -{Math.round(((form.basePrice - form.salePrice) / form.basePrice) * 100)}% OFF
                    </span>
                  )}
                </label>

                {form.hasOffer && (
                  <div className="space-y-3 pt-1 border-t border-[#F49BC2]/30">
                    {/* Quick Discount Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-gray-600 mr-1">
                        Descuento rápido:
                      </span>
                      {[10, 15, 20, 25, 30, 40].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            const nextSale = Math.max(
                              1,
                              Math.round(form.basePrice * (1 - pct / 100))
                            );
                            setForm({ ...form, offerPct: pct, salePrice: nextSale });
                          }}
                          className={`px-2.5 py-1 rounded-full text-xs font-extrabold transition ${
                            Math.round(
                              ((form.basePrice - form.salePrice) / form.basePrice) * 100
                            ) === pct
                              ? 'bg-[#d84e85] text-white'
                              : 'bg-white text-[#d84e85] border border-[#F49BC2]/50 hover:bg-[#F49BC2]/20'
                          }`}
                        >
                          -{pct}%
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1">
                          % de Descuento
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="90"
                          value={form.offerPct}
                          onChange={(e) => {
                            const pct = Math.min(90, Math.max(1, Number(e.target.value) || 0));
                            const nextSale = Math.max(
                              1,
                              Math.round(form.basePrice * (1 - pct / 100))
                            );
                            setForm({ ...form, offerPct: pct, salePrice: nextSale });
                          }}
                          className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1">
                          Precio Final en Oferta (ARS)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max={Math.max(1, form.basePrice - 1)}
                          value={form.salePrice}
                          onChange={(e) => {
                            const nextSale = Number(e.target.value) || 0;
                            const pct =
                              form.basePrice > 0 && nextSale < form.basePrice
                                ? Math.max(
                                    1,
                                    Math.round(
                                      ((form.basePrice - nextSale) / form.basePrice) * 100
                                    )
                                  )
                                : 0;
                            setForm({ ...form, salePrice: nextSale, offerPct: pct });
                          }}
                          className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-[#F49BC2] bg-white focus:outline-none focus:border-black"
                        />
                      </div>
                    </div>

                    {/* Offer Live Preview */}
                    {form.salePrice > 0 && form.salePrice < form.basePrice && (
                      <div className="bg-white p-3 rounded-xl border border-[#F49BC2]/40 flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-bold text-gray-600">
                          Vista previa en la tienda:
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-extrabold text-[#262124]">
                            {formatCurrency(form.salePrice)}
                          </span>
                          <span className="text-xs text-gray-400 line-through">
                            {formatCurrency(form.basePrice)}
                          </span>
                          <span className="text-xs font-extrabold text-[#d84e85]">
                            Ahorra {formatCurrency(form.basePrice - form.salePrice)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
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

      {/* CSV Import / Export Modal (Compatible with Excel & Tiendanube CSV) */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setCsvModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-xs font-extrabold tracking-[0.2em] text-[#e06c9f] uppercase block">
                  Excel & Tiendanube
                </span>
                <h2 className="text-xl font-extrabold text-[#262124]">
                  Importar y Exportar Productos (CSV)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="p-1 text-gray-400 hover:text-black"
              >
                <X size={20} />
              </button>
            </div>

            {/* Step 1: Export / Download Template */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gray-50 border border-gray-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-[#262124]">
                  1. Exportar catálogo actual o descargar plantilla
                </h3>
                <p className="text-xs text-gray-600">
                  Podés abrir el archivo en Excel, modificar precios o textos y volver a subirlo abajo.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleExportCsv(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-gray-300 bg-white hover:border-black text-xs font-bold text-gray-700 transition"
                >
                  <Download size={14} />
                  <span>Plantilla ejemplo</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#151515] hover:bg-black text-white text-xs font-bold transition"
                >
                  <Download size={14} />
                  <span>Exportar todo ({products.length})</span>
                </button>
              </div>
            </div>

            {/* Step 2: Drag & Drop CSV File */}
            <div className="space-y-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-[#262124]">
                  2. Subir archivo CSV (de Excel o exportado desde Tiendanube)
                </h3>
                <p className="text-xs text-gray-500">
                  Reconoce automáticamente tanto la plantilla de Moldecito como el CSV que exporta Tiendanube (con sus fotos, títulos y precios).
                </p>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingCsv(true);
                }}
                onDragLeave={() => setIsDraggingCsv(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingCsv(false);
                  handleCsvFileSelected(e.dataTransfer.files?.[0]);
                }}
                onClick={() => csvInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                  isDraggingCsv
                    ? 'border-[#d84e85] bg-[#FBE4EE]/60'
                    : 'border-gray-300 hover:border-[#F49BC2] bg-[#fbf8f9] hover:bg-[#FBE4EE]/25'
                }`}
              >
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => handleCsvFileSelected(e.target.files?.[0])}
                />
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-[#FBE4EE] text-[#d84e85] flex items-center justify-center">
                    <Upload size={22} />
                  </div>
                  <div className="text-sm font-extrabold text-[#262124]">
                    {csvFileName
                      ? `Archivo cargado: ${csvFileName}`
                      : 'Arrastrá tu archivo .CSV acá o hacé clic para seleccionarlo'}
                  </div>
                  <span className="text-xs text-gray-500">
                    Si el producto ya existe lo actualiza; si es nuevo lo agrega al catálogo
                  </span>
                </div>
              </div>

              {csvError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm font-semibold text-red-700">
                  {csvError}
                </div>
              )}
            </div>

            {/* Step 3: Live Preview Table before Confirming */}
            {csvPreviewRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
                    Vista previa: {csvPreviewRows.length} productos detectados
                  </span>
                  <span className="text-xs text-gray-500">
                    Revisá antes de confirmar
                  </span>
                </div>

                <div className="border border-gray-200 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 font-extrabold uppercase text-gray-500">
                        <th className="py-2.5 px-3">Acción</th>
                        <th className="py-2.5 px-3">Producto</th>
                        <th className="py-2.5 px-3">Categoría</th>
                        <th className="py-2.5 px-3 text-right">Precio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {csvPreviewRows.map((row, i) => {
                        const exists = products.some(
                          (p) =>
                            p.slug.toLowerCase() === row.slug.toLowerCase() ||
                            p.name.trim().toLowerCase() === row.name.trim().toLowerCase()
                        );
                        return (
                          <tr key={i} className="hover:bg-gray-50/60">
                            <td className="py-2 px-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                  exists
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {exists ? 'Actualiza' : 'Nuevo'}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-2">
                                {row.images[0] && (
                                  <img
                                    src={getProductImageUrl(row.images[0])}
                                    alt=""
                                    className="w-8 h-8 rounded-lg object-cover bg-gray-100 flex-shrink-0"
                                  />
                                )}
                                <span className="font-bold text-gray-900 line-clamp-1">
                                  {row.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-gray-600 font-medium">
                              {row.categoryNameOrSlug}
                            </td>
                            <td className="py-2 px-3 text-right font-extrabold text-gray-900">
                              {formatCurrency(row.basePrice)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-gray-300 text-xs font-bold uppercase tracking-wider text-gray-700"
              >
                Cerrar
              </button>
              {csvPreviewRows.length > 0 && (
                <button
                  type="button"
                  disabled={importingCsv}
                  onClick={handleConfirmCsvImport}
                  className="px-6 py-2.5 rounded-full bg-[#151515] hover:bg-black disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider"
                >
                  {importingCsv
                    ? 'Importando...'
                    : `Confirmar Importación (${csvPreviewRows.length})`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Price Updater Modal */}
      {bulkPriceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setBulkPriceOpen(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-xs font-extrabold tracking-[0.2em] text-[#e06c9f] uppercase block">
                  Herramienta Rápida
                </span>
                <h2 className="text-xl font-extrabold text-[#262124]">
                  Actualizador Masivo de Precios
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBulkPriceOpen(false)}
                className="p-1 text-gray-400 hover:text-black"
              >
                <X size={20} />
              </button>
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-gray-100">
              <button
                type="button"
                onClick={() => setBulkMode('pct')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                  bulkMode === 'pct'
                    ? 'bg-white text-[#262124] shadow-2xs'
                    : 'text-gray-600 hover:text-black'
                }`}
              >
                Por Porcentaje (+ / - %)
              </button>
              <button
                type="button"
                onClick={() => setBulkMode('scale')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                  bulkMode === 'scale'
                    ? 'bg-white text-[#262124] shadow-2xs'
                    : 'text-gray-600 hover:text-black'
                }`}
              >
                Fijar Escala Manual ($)
              </button>
            </div>

            <form onSubmit={handleApplyBulkPrice} className="space-y-5">
              {bulkMode === 'pct' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-800 mb-1.5">
                        ¿A qué productos aplicar?
                      </label>
                      <select
                        value={bulkCategory}
                        onChange={(e) => setBulkCategory(e.target.value)}
                        className="w-full p-3 text-sm font-semibold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                      >
                        <option value="">Todos los productos + Combos</option>
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>
                            Solo: {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-800 mb-1.5">
                        Porcentaje de ajuste (%)
                      </label>
                      <input
                        type="number"
                        step="1"
                        required
                        value={bulkPct}
                        onChange={(e) => setBulkPct(Number(e.target.value))}
                        className="w-full p-3 text-base font-extrabold rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                      />
                    </div>
                  </div>

                  {/* Quick Percentage Chips */}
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

                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1.5">
                      Redondeo comercial de los precios nuevos
                    </label>
                    <select
                      value={bulkRounding}
                      onChange={(e) =>
                        setBulkRounding(e.target.value as '99' | '50' | '100' | 'exact')
                      }
                      className="w-full p-3 text-sm font-semibold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-black"
                    >
                      <option value="99">Terminado en 99 (ej: $3.299, $2.499)</option>
                      <option value="50">Redondear a múltiplo de $50 (ej: $3.300, $2.550)</option>
                      <option value="100">Redondear a múltiplo de $100 (ej: $3.300, $2.500)</option>
                      <option value="exact">Exacto sin redondear</option>
                    </select>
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
                      <div className="p-4 rounded-2xl bg-[#FBE4EE]/60 border border-[#F49BC2]/45 space-y-2.5">
                        <div className="text-xs font-extrabold uppercase tracking-wider text-[#d84e85]">
                          Vista previa en vivo (Precio actual → Precio nuevo)
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="bg-white p-2.5 rounded-xl border border-[#F49BC2]/30">
                            <div className="text-gray-500 font-bold">1 a 19 moldes</div>
                            <div className="text-gray-400 line-through">
                              {formatCurrency(current.tier1)}
                            </div>
                            <div className="text-base font-extrabold text-[#262124]">
                              {formatCurrency(p1)}
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-[#F49BC2]/30">
                            <div className="text-gray-500 font-bold">20 a 49 u.</div>
                            <div className="text-gray-400 line-through">
                              {formatCurrency(current.tier20)}
                            </div>
                            <div className="text-base font-extrabold text-[#262124]">
                              {formatCurrency(p20)}
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-[#F49BC2]/30">
                            <div className="text-gray-500 font-bold">50 a 79 u.</div>
                            <div className="text-gray-400 line-through">
                              {formatCurrency(current.tier50)}
                            </div>
                            <div className="text-base font-extrabold text-[#262124]">
                              {formatCurrency(p50)}
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-[#F49BC2]/30">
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
                </>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs sm:text-sm text-gray-600">
                    Escribí directamente los 4 precios unitarios de la escala. Todos los moldes del catálogo y los carteles de descuentos de la Home y del Carrito se actualizarán juntos.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1">
                        De 1 a 19 moldes (Individual)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={scaleForm.tier1}
                        onChange={(e) =>
                          setScaleForm({ ...scaleForm, tier1: Number(e.target.value) })
                        }
                        className="w-full p-3 text-base font-extrabold rounded-xl border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1">
                        Llevando 20 o más (c/u)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={scaleForm.tier20}
                        onChange={(e) =>
                          setScaleForm({ ...scaleForm, tier20: Number(e.target.value) })
                        }
                        className="w-full p-3 text-base font-extrabold rounded-xl border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1">
                        Llevando 50 o más (c/u)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={scaleForm.tier50}
                        onChange={(e) =>
                          setScaleForm({ ...scaleForm, tier50: Number(e.target.value) })
                        }
                        className="w-full p-3 text-base font-extrabold rounded-xl border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-[#d84e85] mb-1">
                        Llevando 80 o más (Mayorista c/u)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={scaleForm.tier80}
                        onChange={(e) =>
                          setScaleForm({ ...scaleForm, tier80: Number(e.target.value) })
                        }
                        className="w-full p-3 text-base font-extrabold rounded-xl border border-gray-300"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setBulkPriceOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-gray-300 text-xs font-bold uppercase tracking-wider text-gray-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#151515] hover:bg-black text-white text-xs font-bold uppercase tracking-wider"
                >
                  Aplicar Nuevos Precios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
