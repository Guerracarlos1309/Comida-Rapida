import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, ShoppingBag, Check, CopyPlus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';

function cloneOptions(opts = {}) {
  const copy = {};
  Object.entries(opts || {}).forEach(([key, val]) => {
    copy[key] = Array.isArray(val) ? [...val] : val;
  });
  return copy;
}

function buildInitialOptions(item) {
  const initial = {};
  if (item?.selectedOptions && Object.keys(item.selectedOptions).length > 0) {
    return cloneOptions(item.selectedOptions);
  }
  if (item?.options) {
    item.options.forEach(opt => {
      if (opt.type === 'single') initial[opt.name] = opt.choices[0];
      else if (opt.type === 'multi') initial[opt.name] = [...opt.choices];
      else if (opt.type === 'checkboxes') initial[opt.name] = [];
    });
  }
  return initial;
}

function computeExtraPriceUsd(item, selectedOptions = {}) {
  let extra = 0;
  if (item?.options) {
    item.options.forEach(opt => {
      if (opt.type === 'checkboxes' && selectedOptions[opt.name]) {
        opt.choices.forEach(ch => {
          if (selectedOptions[opt.name].includes(ch.label)) {
            extra += Number(ch.price_usd || 0);
          }
        });
      }
    });
  }
  return extra;
}

export default function ItemModal({ item, mode = 'add', editingCartItemId = null, onClose }) {
  const { addToCart, updateCartItem } = useCart();
  const { formatPrice, getEquivalentText } = useCurrency();
  const { isDark } = useTheme();

  const [variants, setVariants] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Sync form state and body scroll lock whenever item or mode changes
  useEffect(() => {
    if (!item) return;
    setVariants([
      {
        uid: `v-${Date.now()}-0`,
        quantity: mode === 'edit' ? (item.quantity || 1) : 1,
        selectedOptions: buildInitialOptions(item),
        instructions: item.instructions || '',
      },
    ]);
    setActiveIndex(0);

    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [item, mode, editingCartItemId]);

  if (!item || variants.length === 0) return null;

  const safeIndex = Math.min(activeIndex, variants.length - 1);
  const currentVariant = variants[safeIndex];
  const basePriceUsd = Number(item.base_price_usd ?? item.price_usd);

  const extraPriceUsd = computeExtraPriceUsd(item, currentVariant.selectedOptions);
  const unitPriceUsd = basePriceUsd + extraPriceUsd;

  const totalUnitsCount = variants.reduce((sum, v) => sum + (v.quantity || 1), 0);
  const grandTotalUsd = variants.reduce((sum, v) => {
    const unit = basePriceUsd + computeExtraPriceUsd(item, v.selectedOptions);
    return sum + unit * (v.quantity || 1);
  }, 0);

  const updateCurrentVariant = (updater) => {
    setVariants(prev =>
      prev.map((v, idx) => (idx === safeIndex ? updater(v) : v))
    );
  };

  const handleToggleMulti = (optName, choiceLabel) => {
    updateCurrentVariant(v => {
      const current = v.selectedOptions[optName] || [];
      const updated = current.includes(choiceLabel)
        ? current.filter(c => c !== choiceLabel)
        : [...current, choiceLabel];
      return {
        ...v,
        selectedOptions: { ...v.selectedOptions, [optName]: updated },
      };
    });
  };

  const handleSelectSingle = (optName, choice) => {
    updateCurrentVariant(v => ({
      ...v,
      selectedOptions: { ...v.selectedOptions, [optName]: choice },
    }));
  };

  const handleAddAnotherVariant = () => {
    const cloned = {
      uid: `v-${Date.now()}-${variants.length}`,
      quantity: 1,
      selectedOptions: cloneOptions(currentVariant.selectedOptions),
      instructions: currentVariant.instructions || '',
    };
    setVariants(prev => [...prev, cloned]);
    setActiveIndex(variants.length);
  };

  const handleRemoveVariant = (idxToRemove, e) => {
    e.stopPropagation();
    if (variants.length <= 1) return;
    setVariants(prev => prev.filter((_, i) => i !== idxToRemove));
    if (safeIndex >= idxToRemove && safeIndex > 0) {
      setActiveIndex(safeIndex - 1);
    }
  };

  const handleConfirm = () => {
    if (mode === 'edit' && editingCartItemId) {
      updateCartItem(
        editingCartItemId,
        item,
        currentVariant.quantity,
        cloneOptions(currentVariant.selectedOptions),
        extraPriceUsd,
        currentVariant.instructions
      );
    } else {
      variants.forEach((v, idx) => {
        const vExtra = computeExtraPriceUsd(item, v.selectedOptions);
        const openDrawer = idx === variants.length - 1;
        addToCart(
          item,
          v.quantity,
          cloneOptions(v.selectedOptions),
          vExtra,
          v.instructions,
          openDrawer
        );
      });
    }
    onClose();
  };

  return (
      <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 overflow-hidden">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={onClose} />

        <div
          className={`animate-soft-in relative z-10 w-full sm:max-w-2xl h-[90vh] sm:h-auto sm:max-h-[88vh] rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-xl flex flex-col border transition-colors duration-200 ${
            isDark ? 'bg-black border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900'
          }`}
        >
          {/* Drag handle for mobile sheet */}
          <div className="sm:hidden absolute top-2 left-1/2 -translate-x-1/2 z-30 w-10 h-1 bg-white/40 rounded-full" />

          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-3 right-3 z-30 w-9 h-9 flex items-center justify-center rounded-full bg-black/80 text-white border border-white/20 shadow-lg hover:bg-black transition active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Top Image */}
          <div className="relative h-32 sm:h-44 w-full flex-shrink-0 bg-zinc-900">
            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            {item.badge && (
              <span className="absolute top-3 left-3 bg-orange-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg z-20">
                {item.badge}
              </span>
            )}
            <div className="absolute bottom-3 left-4 right-14 text-white z-20">
              <h3 className="text-lg sm:text-2xl font-black leading-tight">{item.name}</h3>
              <p className="text-xs text-zinc-300 mt-0.5 line-clamp-1">{item.description}</p>
            </div>
          </div>

          {/* Multi-Unit Switcher Bar (visible when user adds 2+ customized units in the same modal) */}
          {mode !== 'edit' && variants.length > 1 && (
            <div
              className={`px-4 py-2.5 border-b flex items-center gap-2 overflow-x-auto flex-shrink-0 scrollbar-none ${
                isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              {variants.map((v, idx) => {
                const vTotal = (basePriceUsd + computeExtraPriceUsd(item, v.selectedOptions)) * (v.quantity || 1);
                const isActive = idx === safeIndex;
                return (
                  <div
                    key={v.uid}
                    className={`flex items-center rounded-xl text-xs font-black whitespace-nowrap border transition flex-shrink-0 overflow-hidden ${
                      isActive
                        ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white border-orange-400 shadow-md'
                        : isDark
                          ? 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                          : 'bg-white border-zinc-300 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className="pl-3 pr-1.5 py-1.5"
                    >
                      #{idx + 1} {v.quantity > 1 ? `(${v.quantity}x)` : ''} · {formatPrice(vTotal)}
                    </button>
                    <button
                      type="button"
                      aria-label={`Quitar unidad ${idx + 1}`}
                      onClick={(e) => handleRemoveVariant(idx, e)}
                      className={`mr-1.5 w-5 h-5 rounded-full flex items-center justify-center ${
                        isActive ? 'hover:bg-black/25' : 'hover:bg-red-500/20 hover:text-red-500'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleAddAnotherVariant}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black border border-dashed whitespace-nowrap flex-shrink-0 transition ${
                  isDark
                    ? 'border-amber-500/50 text-amber-400 hover:bg-amber-500/10'
                    : 'border-amber-500 text-amber-700 hover:bg-amber-50'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Otro</span>
              </button>
            </div>
          )}

          {/* Scrollable Options Content */}
          <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 min-h-0">
            
            {/* Price Display */}
            <div className={`p-3 rounded-xl border flex items-center justify-between ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
            }`}>
              <div>
                <span className={`text-xs font-bold block ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                  {variants.length > 1 ? `Personalizando #${safeIndex + 1} de ${variants.length}:` : 'Precio Unitario:'}
                </span>
                {variants.length > 1 && (
                  <span className="text-[10px] text-orange-500 font-bold">
                    Cambia solo lo que necesites para esta unidad
                  </span>
                )}
              </div>
              <div className="text-right">
                <span className="text-base sm:text-lg font-black text-amber-500">{formatPrice(unitPriceUsd)}</span>
                <span className="block text-[10px] text-zinc-500 hidden sm:block">{getEquivalentText(unitPriceUsd)}</span>
              </div>
            </div>

            {/* Customization Options */}
            {item.options && item.options.map((opt, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-orange-500">{opt.name}</h4>
                  <span className={`text-[10px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                    {opt.type === 'single' ? 'Elige 1' : 'Selecciona'}
                  </span>
                </div>

                {opt.type === 'single' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {opt.choices.map((choice, cIdx) => {
                      const isSelected = currentVariant.selectedOptions[opt.name] === choice;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => handleSelectSingle(opt.name, choice)}
                          className={`p-3 rounded-xl text-left border text-xs font-bold flex items-center justify-between transition min-h-[44px] ${
                            isSelected
                              ? 'bg-orange-500/20 border-orange-500 text-orange-500'
                              : isDark 
                                ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700' 
                                : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <span>{choice}</span>
                          {isSelected && <Check className="w-4 h-4 text-orange-500" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {opt.type === 'multi' && (
                  <div className="grid grid-cols-2 gap-2">
                    {opt.choices.map((choice, cIdx) => {
                      const isChecked = (currentVariant.selectedOptions[opt.name] || []).includes(choice);
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => handleToggleMulti(opt.name, choice)}
                          className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-between min-h-[44px] ${
                            isChecked
                              ? 'bg-amber-500/20 border-amber-500 text-amber-500'
                              : isDark 
                                ? 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white' 
                                : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:text-black line-through opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                              isChecked 
                                ? 'bg-amber-500 border-amber-500 text-black' 
                                : isDark ? 'border-zinc-700 bg-zinc-950' : 'border-zinc-400 bg-white'
                            }`}>
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span>{choice}</span>
                          </div>
                          <span className="text-[10px] font-semibold opacity-80">
                            {isChecked ? 'Incluido' : 'Sin'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {opt.type === 'checkboxes' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {opt.choices.map((ch, cIdx) => {
                      const isChecked = (currentVariant.selectedOptions[opt.name] || []).includes(ch.label);
                      const hasPrice = Number(ch.price_usd || 0) > 0;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => handleToggleMulti(opt.name, ch.label)}
                          className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition min-h-[44px] ${
                            isChecked
                              ? 'bg-orange-500/20 border-orange-500 text-orange-500'
                              : isDark 
                                ? 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700' 
                                : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                              isChecked 
                                ? 'bg-orange-500 border-orange-500 text-white' 
                                : isDark ? 'border-zinc-700 bg-zinc-950' : 'border-zinc-400 bg-white'
                            }`}>
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span>{ch.label}</span>
                          </div>
                          {hasPrice ? (
                            <span className="text-amber-500 font-black">+{formatPrice(ch.price_usd)}</span>
                          ) : (
                            <span className="text-[10px] font-semibold opacity-70">
                              {isChecked ? 'Agregado' : 'Opcional'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

              </div>
            ))}

            {/* Special Instructions / Indicaciones especiales */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/40">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-orange-500">
                  Nota o instrucción especial
                </label>
                <span className={`text-[10px] ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>Opcional</span>
              </div>
              <textarea
                value={currentVariant.instructions}
                onChange={(e) =>
                  updateCurrentVariant(v => ({ ...v, instructions: e.target.value }))
                }
                placeholder="Ej. Sin cebolla, con extra salsa tártara, carne bien dorada..."
                rows={2}
                className={`w-full p-3 rounded-xl border text-xs focus:outline-none focus:border-orange-500 resize-none ${
                  isDark
                    ? 'bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
                }`}
              />
            </div>
          </div>

          {/* Footer */}
          <div className={`p-3.5 sm:p-5 border-t space-y-2.5 flex-shrink-0 ${
            isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
          }`}>
            {mode !== 'edit' && (
              <button
                type="button"
                onClick={handleAddAnotherVariant}
                className={`w-full py-2.5 px-4 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition active:scale-95 ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 hover:bg-amber-500/20'
                    : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <CopyPlus className="w-4 h-4" />
                <span>Pedir otro igual o cambiando algo (en esta misma pantalla)</span>
              </button>
            )}

            <div className="flex items-center gap-3">
              {/* Quantity Controls for active variant */}
              <div className={`flex items-center gap-2 border px-2.5 py-1.5 rounded-2xl flex-shrink-0 ${
                isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-300'
              }`}>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentVariant(v => ({
                      ...v,
                      quantity: Math.max(1, (v.quantity || 1) - 1),
                    }))
                  }
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                    isDark ? 'bg-zinc-800 text-white' : 'bg-zinc-200 text-zinc-900'
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className={`font-black text-base px-1.5 ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                  {currentVariant.quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentVariant(v => ({
                      ...v,
                      quantity: (v.quantity || 1) + 1,
                    }))
                  }
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                    isDark ? 'bg-zinc-800 text-white' : 'bg-zinc-200 text-zinc-900'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black py-3 px-4 rounded-2xl shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 text-xs sm:text-sm transition active:scale-95 min-h-[44px]"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {mode === 'edit'
                    ? `Guardar cambios (${formatPrice(grandTotalUsd)})`
                    : variants.length > 1
                      ? `Enviar ${totalUnitsCount} al carrito (${formatPrice(grandTotalUsd)})`
                      : `Agregar (${formatPrice(grandTotalUsd)})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
  );
}
