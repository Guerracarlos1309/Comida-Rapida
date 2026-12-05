import React, { useEffect } from 'react';
import {
  X,
  ChefHat,
  Bike,
  CheckCircle2,
  XCircle,
  MapPin,
  Phone,
  Clock,
  ExternalLink,
  Check,
  Ban,
  PlusCircle,
  MessageSquareText,
  Receipt,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';

/**
 * Computes structured ingredient breakdown for a single order item,
 * distinguishing included ingredients, explicitly removed ingredients,
 * paid/free extras, and single-choice selections.
 */
export function getItemIngredientBreakdown(item) {
  const included = [];
  const removed = [];
  const extras = [];
  const singles = [];

  const selected = item?.selectedOptions || {};
  const optionDefs = Array.isArray(item?.options) ? item.options : [];
  const handledKeys = new Set();

  optionDefs.forEach((opt) => {
    handledKeys.add(opt.name);
    const val = selected[opt.name];

    if (opt.type === 'multi') {
      const chosenArr = Array.isArray(val) ? val : [];
      (opt.choices || []).forEach((choice) => {
        if (chosenArr.includes(choice)) {
          included.push(choice);
        } else {
          removed.push(choice);
        }
      });
    } else if (opt.type === 'checkboxes') {
      const chosenArr = Array.isArray(val) ? val : [];
      chosenArr.forEach((ch) => extras.push(ch));
    } else if (opt.type === 'single') {
      if (val) singles.push({ label: opt.name, value: val });
    }
  });

  // Fallback for any keys in selectedOptions not covered by item.options (e.g. legacy orders)
  Object.entries(selected).forEach(([key, val]) => {
    if (handledKeys.has(key)) return;
    if (Array.isArray(val)) {
      if (key.toLowerCase().includes('adicional')) {
        val.forEach((v) => extras.push(v));
      } else {
        val.forEach((v) => included.push(v));
      }
    } else if (val) {
      singles.push({ label: key, value: val });
    }
  });

  return { included, removed, extras, singles };
}

export default function KitchenOrderModal({ order, onClose, onUpdateStatus }) {
  const { isDark } = useTheme();
  const { EXCHANGE_RATES } = useCurrency();

  useEffect(() => {
    if (!order) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [order]);

  if (!order) return null;

  const mapsUrl =
    order.delivery_lat && order.delivery_lng
      ? `https://www.google.com/maps?q=${order.delivery_lat},${order.delivery_lng}`
      : '';
  const symbol = EXCHANGE_RATES[order.currency]?.symbol || '$';

  const handleStatusClick = async (nextStatus) => {
    if (onUpdateStatus) {
      await onUpdateStatus(order.id, nextStatus);
    }
  };

  return (
      <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 overflow-hidden">
        <div className="absolute inset-0" onClick={onClose} />

        <div
          className={`animate-soft-in relative z-10 w-full sm:max-w-3xl max-h-[94vh] flex flex-col rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden border ${
            isDark ? 'bg-black border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900'
          }`}
        >
          {/* Top Header */}
          <div
            className={`p-4 sm:p-6 border-b flex items-center justify-between gap-3 flex-shrink-0 ${
              isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-orange-500/20 text-orange-500 border border-orange-500/40 flex items-center justify-center flex-shrink-0">
                <Receipt className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-2xl font-black font-mono text-amber-500">
                    Comanda #{order.order_code}
                  </h2>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                      order.status === 'PENDIENTE'
                        ? 'bg-orange-500/20 text-orange-500 border-orange-500/40'
                        : order.status === 'EN_PREPARACION'
                          ? 'bg-amber-500/20 text-amber-500 border-amber-500/40'
                          : order.status === 'EN_CAMINO'
                            ? 'bg-blue-500/20 text-blue-500 border-blue-500/40'
                            : order.status === 'CANCELADO'
                              ? 'bg-red-500/20 text-red-500 border-red-500/40'
                              : 'bg-emerald-500/20 text-emerald-500 border-emerald-500/40'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
                <span className={`text-xs flex items-center gap-1 mt-0.5 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(order.created_at || Date.now()).toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              className={`p-2 rounded-full transition flex-shrink-0 ${
                isDark ? 'text-zinc-400 hover:text-white hover:bg-zinc-800' : 'text-zinc-600 hover:text-black hover:bg-zinc-200'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-5">
            {/* Customer & Delivery Box */}
            <div
              className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 gap-4 ${
                isDark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              <div className="space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-orange-500 block">
                  Cliente
                </span>
                <p className="text-base font-black">{order.customer_name}</p>
                <a
                  href={`tel:${order.customer_phone}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-500 hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{order.customer_phone}</span>
                </a>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-orange-500 block">
                  Entrega
                </span>
                <div className="flex items-start gap-2 text-xs">
                  <MapPin className="w-4 h-4 text-orange-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold leading-snug">{order.delivery_address}</p>
                    {order.delivery_notes && (
                      <p className={`text-[11px] mt-1 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                        Ref: {order.delivery_notes}
                      </p>
                    )}
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-black text-amber-500 hover:underline mt-1"
                      >
                        <span>Abrir en Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Kitchen Preparation List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-orange-500">
                  Preparación exacta de cada producto ({(order.items || []).length} ítem(s))
                </h3>
              </div>

              <div className="space-y-3">
                {(order.items || []).map((it, idx) => {
                  const { included, removed, extras, singles } = getItemIngredientBreakdown(it);
                  const hasAnyDetail =
                    included.length > 0 ||
                    removed.length > 0 ||
                    extras.length > 0 ||
                    singles.length > 0 ||
                    Boolean(it.instructions);

                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border-2 space-y-3 ${
                        removed.length > 0 || it.instructions
                          ? isDark
                            ? 'bg-zinc-900 border-amber-500/40'
                            : 'bg-amber-50/40 border-amber-300'
                          : isDark
                            ? 'bg-zinc-900/90 border-zinc-800'
                            : 'bg-white border-zinc-200 shadow-sm'
                      }`}
                    >
                      {/* Product Header */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {it.image_url && (
                            <img
                              src={it.image_url}
                              alt={it.name}
                              className="w-12 h-12 rounded-xl object-cover border border-zinc-700/40 flex-shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-lg bg-orange-600 text-white text-sm font-black">
                                {it.quantity}x
                              </span>
                              <h4 className="text-base sm:text-lg font-black leading-tight">
                                {it.name}
                              </h4>
                            </div>
                            <span className={`text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                              Unitario: ${Number(it.price_usd).toFixed(2)} USD
                            </span>
                          </div>
                        </div>

                        <span className="text-sm sm:text-base font-black text-amber-500 flex-shrink-0">
                          ${(Number(it.price_usd) * Number(it.quantity)).toFixed(2)}
                        </span>
                      </div>

                      {/* Ingredients & Customizations Grid */}
                      {hasAnyDetail ? (
                        <div className="space-y-2.5 pt-2 border-t border-zinc-800/30">
                          {/* Removed ingredients — HIGH VISIBILITY */}
                          {removed.length > 0 && (
                            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/40">
                              <span className="text-[10px] font-black uppercase tracking-wider text-red-400 block mb-1.5">
                                ⚠ NO PONER (Quitado por el cliente):
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {removed.map((ing) => (
                                  <span
                                    key={ing}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-black"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>SIN {ing}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Included base ingredients */}
                          {included.length > 0 && (
                            <div>
                              <span className={`text-[10px] font-black uppercase tracking-wider block mb-1.5 ${
                                isDark ? 'text-emerald-400' : 'text-emerald-700'
                              }`}>
                                ✓ Ingredientes que SÍ lleva:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {included.map((ing) => (
                                  <span
                                    key={ing}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                      isDark
                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                        : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{ing}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Extras / Adicionales */}
                          {extras.length > 0 && (
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-amber-500 block mb-1.5">
                                + Adicionales / Extras:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {extras.map((ext) => (
                                  <span
                                    key={ext}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black border ${
                                      isDark
                                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                        : 'bg-amber-50 border-amber-300 text-amber-800'
                                    }`}
                                  >
                                    <PlusCircle className="w-3.5 h-3.5" />
                                    <span>{ext}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Single-choice options (sabor, tamaño, etc.) */}
                          {singles.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {singles.map((s) => (
                                <span
                                  key={s.label}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${
                                    isDark
                                      ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                                      : 'bg-sky-50 border-sky-300 text-sky-800'
                                  }`}
                                >
                                  <span className="opacity-75">{s.label}:</span>
                                  <strong className="font-black">{s.value}</strong>
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Customer special note */}
                          {it.instructions && (
                            <div
                              className={`p-2.5 rounded-xl border flex items-start gap-2 text-xs ${
                                isDark
                                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                                  : 'bg-amber-50 border-amber-300 text-amber-900'
                              }`}
                            >
                              <MessageSquareText className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                              <div>
                                <strong className="font-black uppercase text-[10px] block">
                                  Nota especial del cliente:
                                </strong>
                                <span className="font-bold">"{it.instructions}"</span>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className={`text-xs italic ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                          Preparación estándar sin modificaciones adicionales.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment Totals */}
            <div
              className={`p-4 rounded-2xl border space-y-1.5 text-xs ${
                isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              <div className="flex justify-between">
                <span className={isDark ? 'text-zinc-400' : 'text-zinc-600'}>Método de Pago:</span>
                <strong className="text-amber-500">
                  {order.currency} ({order.payment_method})
                </strong>
              </div>
              <div className="flex justify-between">
                <span className={isDark ? 'text-zinc-400' : 'text-zinc-600'}>Subtotal + Delivery:</span>
                <span className="font-bold">
                  ${Number(order.subtotal_usd || 0).toFixed(2)} + ${Number(order.delivery_fee_usd || 0).toFixed(2)} USD
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-800/40 flex justify-between text-sm sm:text-base font-black">
                <span>TOTAL A COBRAR:</span>
                <span className="text-emerald-500">
                  {symbol} {Number(order.total_in_currency || order.total_usd).toLocaleString()} (${Number(order.total_usd).toFixed(2)} USD)
                </span>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div
            className={`p-4 sm:p-5 border-t flex flex-wrap items-center gap-2.5 flex-shrink-0 ${
              isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
            }`}
          >
            {order.status === 'PENDIENTE' && (
              <>
                <button
                  type="button"
                  onClick={() => handleStatusClick('EN_PREPARACION')}
                  className="flex-1 bg-amber-500 hover:bg-amber-400 text-black font-black py-3 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
                >
                  <ChefHat className="w-4 h-4" />
                  <span>Pasar a Cocina</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusClick('CANCELADO')}
                  className="px-4 py-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-500 hover:bg-red-500/20 font-black text-xs flex items-center gap-1.5 transition active:scale-95"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancelar</span>
                </button>
              </>
            )}

            {order.status === 'EN_PREPARACION' && (
              <button
                type="button"
                onClick={() => handleStatusClick('EN_CAMINO')}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black py-3 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
              >
                <Bike className="w-4 h-4" />
                <span>Enviar en Delivery</span>
              </button>
            )}

            {order.status === 'EN_CAMINO' && (
              <button
                type="button"
                onClick={() => handleStatusClick('ENTREGADO')}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Marcar Entregado</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`px-5 py-3 rounded-xl text-xs font-bold transition ${
                isDark ? 'bg-zinc-800 hover:bg-zinc-700 text-white' : 'bg-zinc-200 hover:bg-zinc-300 text-zinc-900'
              }`}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
  );
}
