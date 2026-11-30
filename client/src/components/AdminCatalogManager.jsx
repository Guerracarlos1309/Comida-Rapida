import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Save,
  X,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Layers,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { uploadImageFile } from '../utils/imageUpload';

const EMPTY_PRODUCT = {
  id: null,
  name: '',
  category: 'General',
  description: '',
  price_usd: '',
  image_url: '/images/hotdog_hero.png',
  badge: '',
  is_available: true,
  options: [],
};

export default function AdminCatalogManager() {
  const { isDark } = useTheme();
  const { formatPrice } = useCurrency();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [galleryImages, setGalleryImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('Todos');

  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const [menuRes, galleryRes] = await Promise.all([
        fetch('/api/menu?include_unavailable=true'),
        fetch('/api/upload/gallery'),
      ]);
      const menuData = await menuRes.json();
      const galleryData = await galleryRes.json();
      if (Array.isArray(menuData.items)) setItems(menuData.items);
      if (Array.isArray(menuData.categories)) setCategories(menuData.categories);
      if (Array.isArray(galleryData.images)) setGalleryImages(galleryData.images);
    } catch (err) {
      console.error('Error cargando catálogo:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const showToast = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 4000);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImageFile(file);
      setEditingItem((prev) => ({ ...prev, image_url: url }));
      setGalleryImages((prev) => (prev.includes(url) ? prev : [url, ...prev]));
      showToast('success', 'Foto subida y asignada al producto');
    } catch (err) {
      showToast('error', err.message || 'No se pudo subir la foto');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!editingItem.name.trim()) {
      showToast('error', 'Escribe el nombre del producto');
      return;
    }
    const price = Number(editingItem.price_usd);
    if (Number.isNaN(price) || price < 0) {
      showToast('error', 'Ingresa un precio válido en USD');
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editingItem.id);
      const url = isEdit ? `/api/menu/${editingItem.id}` : '/api/menu';
      const method = isEdit ? 'PUT' : 'POST';

      const payload = {
        ...editingItem,
        price_usd: price,
        category: editingItem.category.trim() || 'General',
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando producto');

      await fetchCatalog();
      setEditingItem(null);
      showToast('success', isEdit ? 'Producto actualizado para todos los clientes' : 'Nuevo producto publicado en la tienda');
    } catch (err) {
      showToast('error', err.message || 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const res = await fetch(`/api/menu/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: !item.is_available }),
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, is_available: !it.is_available } : it))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProduct = async (item) => {
    if (!window.confirm(`¿Eliminar "${item.name}" del catálogo?`)) return;
    try {
      const res = await fetch(`/api/menu/${item.id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== item.id));
        showToast('success', 'Producto eliminado');
      }
    } catch (err) {
      showToast('error', 'No se pudo eliminar el producto');
    }
  };

  // Option group helpers inside product editor
  const addOptionGroup = (type) => {
    setEditingItem((prev) => {
      const nextGroup =
        type === 'multi'
          ? { name: 'Ingredientes incluidos (desmarca para quitar)', type: 'multi', choices: ['Salsas', 'Queso', 'Cebolla'] }
          : type === 'checkboxes'
            ? { name: 'Adicionales / Extras', type: 'checkboxes', choices: [{ label: 'Queso Extra', price_usd: 0.5 }, { label: 'Tocineta', price_usd: 1.0 }] }
            : { name: 'Elige una opción', type: 'single', choices: ['Pequeño', 'Mediano', 'Grande'] };
      return { ...prev, options: [...(prev.options || []), nextGroup] };
    });
  };

  const updateOptionGroup = (idx, updater) => {
    setEditingItem((prev) => {
      const next = [...(prev.options || [])];
      next[idx] = updater(next[idx]);
      return { ...prev, options: next };
    });
  };

  const removeOptionGroup = (idx) => {
    setEditingItem((prev) => ({
      ...prev,
      options: (prev.options || []).filter((_, i) => i !== idx),
    }));
  };

  const filteredItems = items.filter((it) => {
    const matchCat = filterCat === 'Todos' || it.category === filterCat;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      String(it.name || '').toLowerCase().includes(q) ||
      String(it.category || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const existingCatNames = [...new Set(items.map((i) => i.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'
        }`}
      >
        <div>
          <h2 className={`text-lg sm:text-xl font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-zinc-900'}`}>
            <Layers className="w-5 h-5 text-orange-500" />
            <span>Gestión de Productos & Fotos</span>
          </h2>
          <p className={`text-xs mt-0.5 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Crea productos, sube fotos desde tu teléfono o PC, organiza categorías y actualiza el menú en tiempo real.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingItem({ ...EMPTY_PRODUCT, category: existingCatNames[0] || 'General' })}
          className="bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black py-3 px-5 rounded-2xl shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 text-xs sm:text-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Producto</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'bg-red-500/10 border-red-500/40 text-red-500'
              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
          }`}
        >
          {feedback.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o categoría..."
            className={`w-full border rounded-2xl px-4 py-2.5 pl-10 text-xs focus:outline-none focus:border-orange-500 ${
              isDark
                ? 'bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500'
                : 'bg-white border-zinc-300 text-zinc-900 placeholder-zinc-400'
            }`}
          />
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
        </div>

        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className={`border rounded-2xl px-4 py-2.5 text-xs font-bold focus:outline-none cursor-pointer ${
            isDark ? 'bg-zinc-900 border-zinc-800 text-amber-400' : 'bg-white border-zinc-300 text-orange-600'
          }`}
        >
          {(categories.length > 0 ? categories : ['Todos']).map((cat) => (
            <option key={cat} value={cat} className={isDark ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-900'}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className={`h-64 rounded-3xl animate-pulse border ${isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-100 border-zinc-200'}`} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-3xl border overflow-hidden flex flex-col justify-between transition ${
                !item.is_available ? 'opacity-65' : ''
              } ${isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}
            >
              <div>
                <div className="relative h-40 bg-zinc-950">
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-2.5 left-2.5 bg-black/75 text-white text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/15">
                    {item.category}
                  </span>
                  {item.badge && (
                    <span className="absolute top-2.5 right-2.5 bg-orange-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full">
                      {item.badge}
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 bg-black/85 text-amber-400 text-sm font-black px-3 py-1 rounded-xl border border-zinc-700">
                    {formatPrice(item.price_usd)}
                  </span>
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`font-black text-sm leading-snug ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                      {item.name}
                    </h3>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border flex-shrink-0 ${
                        item.is_available
                          ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                          : 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30'
                      }`}
                    >
                      {item.is_available ? 'Activo' : 'Oculto'}
                    </span>
                  </div>
                  <p className={`text-xs line-clamp-2 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                    {item.description || 'Sin descripción'}
                  </p>
                  <p className={`text-[10px] font-bold ${isDark ? 'text-zinc-500' : 'text-zinc-500'}`}>
                    {item.options?.length || 0} grupo(s) de personalización
                  </p>
                </div>
              </div>

              <div className={`p-3 border-t flex items-center gap-2 ${isDark ? 'border-zinc-800' : 'border-zinc-200'}`}>
                <button
                  type="button"
                  onClick={() => setEditingItem(JSON.parse(JSON.stringify(item)))}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition active:scale-95 ${
                    isDark
                      ? 'bg-zinc-950 border-zinc-700 text-white hover:border-orange-500'
                      : 'bg-zinc-50 border-zinc-300 text-zinc-900 hover:border-orange-500'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleAvailability(item)}
                  title={item.is_available ? 'Ocultar temporalmente' : 'Mostrar en el menú'}
                  className={`p-2 rounded-xl border transition active:scale-95 ${
                    isDark ? 'bg-zinc-950 border-zinc-700 text-zinc-300' : 'bg-zinc-50 border-zinc-300 text-zinc-700'
                  }`}
                >
                  {item.is_available ? <Eye className="w-4 h-4 text-emerald-500" /> : <EyeOff className="w-4 h-4 text-zinc-400" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteProduct(item)}
                  title="Eliminar producto"
                  className="p-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-500 hover:bg-red-500/20 transition active:scale-95"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product Editor Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-[105] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="absolute inset-0" onClick={() => setEditingItem(null)} />

          <div
            className={`relative z-10 w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden ${
              isDark ? 'bg-black border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className={`p-4 sm:p-5 border-b flex items-center justify-between ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
              <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-500" />
                <span>{editingItem.id ? 'Editar Producto' : 'Crear Nuevo Producto'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className={`p-2 rounded-full ${isDark ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-zinc-200 text-zinc-600'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form id="product-editor-form" onSubmit={handleSaveProduct} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
              {/* Photo Upload & Preview */}
              <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                <label className="text-xs font-black uppercase text-orange-500 block">
                  Foto del Producto
                </label>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <img
                    src={editingItem.image_url || '/images/hotdog_hero.png'}
                    alt="Vista previa"
                    className="w-28 h-28 rounded-2xl object-cover border border-zinc-700/50 flex-shrink-0"
                  />

                  <div className="flex-1 w-full space-y-2.5">
                    <label className="w-full cursor-pointer bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow transition active:scale-95">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingPhoto ? 'Subiendo foto...' : 'Subir Foto desde Dispositivo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPhoto}
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="text"
                      value={editingItem.image_url}
                      onChange={(e) => setEditingItem((prev) => ({ ...prev, image_url: e.target.value }))}
                      placeholder="O pega URL / ruta de imagen (/images/...)"
                      className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500 ${
                        isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-white border-zinc-300 text-zinc-900'
                      }`}
                    />
                  </div>
                </div>

                {/* Quick Gallery Picker */}
                {galleryImages.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className={`text-[11px] font-bold flex items-center gap-1 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      <ImageIcon className="w-3.5 h-3.5" />
                      O elige una foto ya subida:
                    </span>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {galleryImages.slice(0, 12).map((imgUrl) => (
                        <button
                          key={imgUrl}
                          type="button"
                          onClick={() => setEditingItem((prev) => ({ ...prev, image_url: imgUrl }))}
                          className={`w-12 h-12 rounded-xl overflow-hidden border-2 flex-shrink-0 transition ${
                            editingItem.image_url === imgUrl ? 'border-orange-500 scale-105' : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">Nombre del producto *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.name}
                    onChange={(e) => setEditingItem((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Ej. Hamburguesa Doble Smash"
                    className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                      isDark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Precio Base (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editingItem.price_usd}
                    onChange={(e) => setEditingItem((prev) => ({ ...prev, price_usd: e.target.value }))}
                    placeholder="Ej. 4.50"
                    className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                      isDark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Categoría *</label>
                  <input
                    type="text"
                    list="catalog-categories-list"
                    required
                    value={editingItem.category}
                    onChange={(e) => setEditingItem((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="Ej. Hamburguesas, Pizzas, Bebidas..."
                    className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                      isDark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                    }`}
                  />
                  <datalist id="catalog-categories-list">
                    {[...new Set(['Perros Calientes', 'Hamburguesas', 'Pizzas', 'Combos', 'Bebidas', 'Postres', ...existingCatNames])].map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Etiqueta / Badge (Opcional)</label>
                  <input
                    type="text"
                    value={editingItem.badge}
                    onChange={(e) => setEditingItem((prev) => ({ ...prev, badge: e.target.value }))}
                    placeholder="Ej. 🔥 MÁS VENDIDO"
                    className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                      isDark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={editingItem.description}
                  onChange={(e) => setEditingItem((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe los ingredientes o presentación del producto..."
                  className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500 resize-none ${
                    isDark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                  }`}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.is_available)}
                  onChange={(e) => setEditingItem((prev) => ({ ...prev, is_available: e.target.checked }))}
                  className="rounded"
                />
                <span>Producto disponible para la venta en la tienda</span>
              </label>

              {/* Customization Options Builder */}
              <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-zinc-900/70 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-black uppercase text-orange-500 block">
                      Opciones de personalización (Opcional)
                    </span>
                    <span className={`text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                      Permite que el cliente quite ingredientes, elija sabor o agregue extras.
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => addOptionGroup('multi')}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500/25"
                  >
                    + Ingredientes quitables
                  </button>
                  <button
                    type="button"
                    onClick={() => addOptionGroup('checkboxes')}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-orange-500/15 text-orange-500 border border-orange-500/30 hover:bg-orange-500/25"
                  >
                    + Adicionales con/sin precio
                  </button>
                  <button
                    type="button"
                    onClick={() => addOptionGroup('single')}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30 hover:bg-blue-500/25"
                  >
                    + Selección única (ej. Tamaño/Sabor)
                  </button>
                </div>

                {(editingItem.options || []).map((opt, oIdx) => (
                  <div
                    key={oIdx}
                    className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-black/60 border-zinc-800' : 'bg-white border-zinc-200'}`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt.name}
                        onChange={(e) =>
                          updateOptionGroup(oIdx, (g) => ({ ...g, name: e.target.value }))
                        }
                        placeholder="Título del grupo"
                        className={`flex-1 border rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                          isDark ? 'bg-zinc-900 border-zinc-700 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => removeOptionGroup(oIdx)}
                        className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {opt.type === 'checkboxes' ? (
                      <div className="space-y-1.5">
                        {(opt.choices || []).map((ch, cIdx) => (
                          <div key={cIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={ch.label}
                              onChange={(e) =>
                                updateOptionGroup(oIdx, (g) => {
                                  const next = [...g.choices];
                                  next[cIdx] = { ...next[cIdx], label: e.target.value };
                                  return { ...g, choices: next };
                                })
                              }
                              placeholder="Extra (ej. Queso Extra)"
                              className={`flex-1 border rounded-lg px-2 py-1 text-xs ${
                                isDark ? 'bg-zinc-900 border-zinc-700 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                              }`}
                            />
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={ch.price_usd}
                              onChange={(e) =>
                                updateOptionGroup(oIdx, (g) => {
                                  const next = [...g.choices];
                                  next[cIdx] = { ...next[cIdx], price_usd: Number(e.target.value) || 0 };
                                  return { ...g, choices: next };
                                })
                              }
                              placeholder="$ USD"
                              className={`w-20 border rounded-lg px-2 py-1 text-xs ${
                                isDark ? 'bg-zinc-900 border-zinc-700 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateOptionGroup(oIdx, (g) => ({
                                  ...g,
                                  choices: g.choices.filter((_, i) => i !== cIdx),
                                }))
                              }
                              className="text-zinc-400 hover:text-red-500 px-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateOptionGroup(oIdx, (g) => ({
                              ...g,
                              choices: [...(g.choices || []), { label: 'Nuevo extra', price_usd: 0 }],
                            }))
                          }
                          className="text-[11px] font-bold text-orange-500 hover:underline"
                        >
                          + Agregar opción extra
                        </button>
                      </div>
                    ) : (
                      <div>
                        <label className={`text-[10px] block mb-1 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                          Opciones separadas por coma:
                        </label>
                        <input
                          type="text"
                          value={(opt.choices || []).join(', ')}
                          onChange={(e) =>
                            updateOptionGroup(oIdx, (g) => ({
                              ...g,
                              choices: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                          placeholder="Ej. Salsas, Queso, Cebolla"
                          className={`w-full border rounded-lg px-2.5 py-1.5 text-xs ${
                            isDark ? 'bg-zinc-900 border-zinc-700 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </form>

            <div className={`p-4 border-t flex items-center gap-3 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className={`px-4 py-3 rounded-xl text-xs font-bold ${isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200 text-zinc-800'}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="product-editor-form"
                disabled={saving}
                className="flex-1 bg-gradient-to-r from-orange-600 to-amber-500 text-white font-black py-3 px-5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-95 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Guardando...' : 'Guardar y Publicar Producto'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
