import React, { useState, useEffect, useRef } from 'react';
import {
  Palette,
  Store,
  Upload,
  Check,
  Save,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useTheme } from '../context/ThemeContext';
import { BACKGROUND_PRESETS } from '../utils/backgroundPresets';
import { uploadImageFile } from '../utils/imageUpload';

const COLOR_SWATCHES = [
  { name: 'Azul Eléctrico', hex: '#00a8e8' },
  { name: 'Verde', hex: '#22c55e' },
  { name: 'Esmeralda', hex: '#10b981' },
  { name: 'Ámbar Dorado', hex: '#f59e0b' },
  { name: 'Naranja Brasa', hex: '#f97316' },
  { name: 'Rojo Tomate', hex: '#ef4444' },
  { name: 'Morado', hex: '#a855f7' },
  { name: 'Rosa', hex: '#ec4899' },
];

export default function AdminAppearanceManager() {
  const { settings, updateSettings } = useSiteConfig();
  const { isDark } = useTheme();

  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const showToast = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 4000);
  };

  const handleSelectPreset = async (presetId) => {
    const next = { ...form, background_preset: presetId };
    setForm(next);
    try {
      await updateSettings({ background_preset: presetId });
      showToast('success', 'Fondo global actualizado para todos los usuarios');
    } catch (err) {
      showToast('error', err.message || 'Error aplicando fondo');
    }
  };

  const colorSaveTimerRef = useRef(null);

  const handleUpdateColor = async (field, hexColor, debounce = false) => {
    setForm((prev) => ({ ...prev, [field]: hexColor }));
    const commit = async () => {
      try {
        await updateSettings({ [field]: hexColor });
        showToast(
          'success',
          field === 'primary_color'
            ? 'Color principal actualizado para todos'
            : 'Color secundario actualizado para todos'
        );
      } catch (err) {
        showToast('error', err.message || 'Error actualizando color');
      }
    };
    if (colorSaveTimerRef.current) {
      clearTimeout(colorSaveTimerRef.current);
    }
    if (debounce) {
      colorSaveTimerRef.current = setTimeout(commit, 180);
    } else {
      await commit();
    }
  };

  const handleResetColors = async () => {
    const defaults = { primary_color: '#00a8e8', secondary_color: '#f59e0b' };
    setForm((prev) => ({ ...prev, ...defaults }));
    try {
      await updateSettings(defaults);
      showToast('success', 'Colores restablecidos a los valores por defecto');
    } catch (err) {
      showToast('error', err.message || 'Error restableciendo colores');
    }
  };

  const handleUploadImage = async (e, fieldName, alsoActivateCustomBg = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldName);
    try {
      const url = await uploadImageFile(file);
      const patch = { [fieldName]: url };
      if (alsoActivateCustomBg) {
        patch.background_preset = 'custom-image';
      }
      setForm((prev) => ({ ...prev, ...patch }));
      await updateSettings(patch);
      showToast('success', 'Imagen subida y aplicada globalmente');
    } catch (err) {
      showToast('error', err.message || 'No se pudo subir la imagen');
    } finally {
      setUploadingField('');
      e.target.value = '';
    }
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings(form);
      showToast('success', 'Configuración global guardada y sincronizada con todos los clientes');
    } catch (err) {
      showToast('error', err.message || 'Error al guardar cambios');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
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

      {/* Section 1: Global Backgrounds Selector */}
      <div
        className={`p-5 sm:p-6 rounded-3xl border space-y-4 ${
          isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'
        }`}
      >
        <div>
          <h2 className={`text-lg sm:text-xl font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-zinc-900'}`}>
            <Palette className="w-5 h-5 text-orange-500" />
            <span>Fondos de la Tienda (Visible para todos los usuarios)</span>
          </h2>
          <p className={`text-xs mt-1 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Selecciona el fondo que verán automáticamente todos los clientes que entren a tu sitio web.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {BACKGROUND_PRESETS.map((preset) => {
            const isSelected = form.background_preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`text-left rounded-2xl border-2 overflow-hidden transition transform active:scale-95 ${
                  isSelected
                    ? 'border-orange-500 shadow-lg shadow-orange-500/20'
                    : isDark
                      ? 'border-zinc-800 hover:border-zinc-700'
                      : 'border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div
                  className="h-20 w-full relative flex items-end p-2.5"
                  style={{ background: preset.previewStyle }}
                >
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      preset.mode === 'light'
                        ? 'bg-white/90 text-zinc-900'
                        : 'bg-black/60 text-white border border-white/15'
                    }`}
                  >
                    {preset.mode === 'light' ? '☀️ Claro' : '🌙 Oscuro'}
                  </span>
                  {isSelected && (
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center shadow">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className={`p-3 ${isDark ? 'bg-zinc-950' : 'bg-zinc-50'}`}>
                  <span className={`text-xs font-black block ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                    {preset.name}
                  </span>
                  <span className={`text-[10px] line-clamp-2 mt-0.5 block ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                    {preset.description}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Custom Uploaded Background Option */}
          <div
            className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between ${
              form.background_preset === 'custom-image'
                ? 'border-orange-500 shadow-lg shadow-orange-500/20'
                : isDark
                  ? 'border-zinc-800'
                  : 'border-zinc-200'
            }`}
          >
            <div
              className="h-20 w-full relative flex items-center justify-center bg-zinc-950 bg-cover bg-center"
              style={
                form.custom_background_url
                  ? { backgroundImage: `url(${form.custom_background_url})` }
                  : undefined
              }
            >
              <div className="absolute inset-0 bg-black/50" />
              <div className="relative z-10 text-center px-2">
                <ImageIcon className="w-5 h-5 text-amber-400 mx-auto mb-0.5" />
                <span className="text-[10px] font-black text-white">Foto Propia</span>
              </div>
              {form.background_preset === 'custom-image' && (
                <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center shadow z-10">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}
            </div>

            <div className={`p-3 space-y-2 ${isDark ? 'bg-zinc-950' : 'bg-zinc-50'}`}>
              <label className="w-full cursor-pointer py-1.5 px-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-black flex items-center justify-center gap-1.5 transition">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingField === 'custom_background_url' ? 'Subiendo...' : 'Subir Fondo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, 'custom_background_url', true)}
                  className="hidden"
                />
              </label>

              {form.custom_background_url && (
                <button
                  type="button"
                  onClick={() => handleSelectPreset('custom-image')}
                  className="w-full py-1 px-2 rounded-lg text-[10px] font-bold border border-amber-500/40 text-amber-500 hover:bg-amber-500/10"
                >
                  Usar foto subida
                </button>
              )}
            </div>
          </div>
        </div>

        {form.background_preset === 'custom-image' && form.custom_background_url && (
          <div className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <span className="text-xs font-bold">
              Oscurecimiento del fondo para mejor lectura ({Math.round(Number(form.background_overlay_opacity || 0.72) * 100)}%):
            </span>
            <input
              type="range"
              min="0.35"
              max="0.92"
              step="0.05"
              value={form.background_overlay_opacity ?? 0.72}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, background_overlay_opacity: Number(e.target.value) }))
              }
              className="w-full sm:w-56 accent-orange-500"
            />
          </div>
        )}
      </div>

      {/* Section 1b: Independent Primary & Secondary Colors */}
      <div
        className={`p-5 sm:p-6 rounded-3xl border space-y-5 ${
          isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className={`text-lg sm:text-xl font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-zinc-900'}`}>
              <Palette className="w-5 h-5 text-amber-500" />
              <span>Colores Principal y Secundario</span>
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
              Cambia cada color por separado: si cambias solo el secundario (ej. verde), únicamente cambiarán los elementos secundarios en toda la web.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetColors}
            className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 self-start sm:self-auto ${
              isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:text-black'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Primary Color Picker */}
          <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-black uppercase block">Color Principal</span>
                <span className={`text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  Botones principales, íconos, bordes activos y etiquetas
                </span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={form.primary_color || '#00a8e8'}
                  onChange={(e) => handleUpdateColor('primary_color', e.target.value, true)}
                  className="w-9 h-9 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="text-[11px] font-mono font-bold uppercase">{form.primary_color || '#00a8e8'}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((sw) => {
                const active = (form.primary_color || '#00a8e8').toLowerCase() === sw.hex;
                return (
                  <button
                    key={`p-${sw.hex}`}
                    type="button"
                    title={sw.name}
                    onClick={() => handleUpdateColor('primary_color', sw.hex)}
                    style={{ backgroundColor: sw.hex }}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition ${
                      active ? 'border-white scale-110 shadow-md' : 'border-transparent opacity-85 hover:opacity-100'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Secondary Color Picker */}
          <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-black uppercase block">Color Secundario</span>
                <span className={`text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  Precios, detalles secundarios, degradados y botones de acción
                </span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={form.secondary_color || '#f59e0b'}
                  onChange={(e) => handleUpdateColor('secondary_color', e.target.value, true)}
                  className="w-9 h-9 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="text-[11px] font-mono font-bold uppercase">{form.secondary_color || '#f59e0b'}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((sw) => {
                const active = (form.secondary_color || '#f59e0b').toLowerCase() === sw.hex;
                return (
                  <button
                    key={`s-${sw.hex}`}
                    type="button"
                    title={sw.name}
                    onClick={() => handleUpdateColor('secondary_color', sw.hex)}
                    style={{ backgroundColor: sw.hex }}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition ${
                      active ? 'border-white scale-110 shadow-md' : 'border-transparent opacity-85 hover:opacity-100'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Color Preview */}
        <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
        }`}>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-bold">Vista previa en vivo:</span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-500/20 text-orange-500 border border-orange-500">
              Principal
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-500 border border-amber-500/40">
              Secundario · $5.00
            </span>
          </div>
          <span className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-600 to-amber-500">
            Botón Combinado
          </span>
        </div>
      </div>

      {/* Section 2: Global Store Branding & Adaptability */}
      <div
        className={`p-5 sm:p-6 rounded-3xl border space-y-5 ${
          isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'
        }`}
      >
        <div>
          <h2 className={`text-lg sm:text-xl font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-zinc-900'}`}>
            <Store className="w-5 h-5 text-orange-500" />
            <span>Identidad Global del Negocio (Adaptable a cualquier tienda)</span>
          </h2>
          <p className={`text-xs mt-1 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Personaliza el nombre, portada, logo, contacto y tarifa de delivery para que se adapte a cualquier tipo de comida o comercio.
          </p>
        </div>

        {/* Hero Image & Logo Uploads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={`p-3.5 rounded-2xl border flex items-center gap-3 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
            <img
              src={form.hero_image_url || '/images/hotdog_hero.png'}
              alt="Portada"
              className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-zinc-700/40"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <span className="text-xs font-black block">Foto Principal de Portada</span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-bold">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingField === 'hero_image_url' ? 'Subiendo...' : 'Cambiar Foto'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, 'hero_image_url')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border flex items-center gap-3 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
            <img
              src={form.logo_url || '/images/hotdog_hero.png'}
              alt="Logo"
              className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-zinc-700/40"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <span className="text-xs font-black block">Logo del Negocio</span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-black">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingField === 'logo_url' ? 'Subiendo...' : 'Subir Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, 'logo_url')}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold block mb-1">Nombre del Negocio *</label>
            <input
              type="text"
              required
              value={form.business_name || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, business_name: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Subtítulo / Eslogan</label>
            <input
              type="text"
              value={form.tagline || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Título de Portada</label>
            <input
              type="text"
              value={form.hero_title || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, hero_title: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Texto Destacado de Portada</label>
            <input
              type="text"
              value={form.hero_highlight || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, hero_highlight: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-bold block mb-1">Descripción de Portada</label>
            <textarea
              rows={2}
              value={form.hero_subtitle || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, hero_subtitle: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500 resize-none ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Teléfono visible</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Número WhatsApp (solo dígitos, con código país)</label>
            <input
              type="text"
              value={form.whatsapp_number || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, whatsapp_number: e.target.value }))}
              placeholder="Ej. 584247842726"
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Dirección del Local</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Tarifa de Delivery (USD)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.delivery_fee_usd ?? 2.5}
              onChange={(e) => setForm((prev) => ({ ...prev, delivery_fee_usd: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-bold block mb-1">Horario de Atención</label>
            <input
              type="text"
              value={form.schedule_text || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, schedule_text: e.target.value }))}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500 ${
                isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black py-3.5 px-6 rounded-2xl shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 text-xs sm:text-sm transition active:scale-95 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Guardando cambios...' : 'Guardar Configuración Global'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
